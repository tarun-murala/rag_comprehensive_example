from fastapi import FastAPI, Depends, HTTPException, BackgroundTasks, UploadFile, File
import shutil
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List
from pydantic import BaseModel
import os

from .database import engine, Base, get_db
from . import models, ingestion, rag, vector_store, evals
from .logging_config import setup_logging

# Setup Logging
logger = setup_logging()

# Create tables
Base.metadata.create_all(bind=engine)

# Initialize Vector DB
vector_store.init_vector_db()

app = FastAPI(title="RAG System API")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Pydantic Models
class BookCreate(BaseModel):
    filename: str
    title: str
    author: str

class BookResponse(BaseModel):
    id: int
    filename: str
    title: str
    author: str
    status: str
    chunk_count: int
    
    class Config:
        orm_mode = True

class ChatRequest(BaseModel):
    message: str

class ChatResponse(BaseModel):
    response: str
    observability: dict
    message_id: str # Added for feedback tracking

class FeedbackRequest(BaseModel):
    message_id: str
    score: int
    comment: str = None

class EvalRequest(BaseModel):
    query: str
    context: str
    answer: str
    message_id: str

class StatsResponse(BaseModel):
    total_books: int
    total_chunks: int
    vector_db_status: str
    system_health: str

@app.get("/")
def read_root():
    logger.info("Root endpoint called")
    return {"status": "ok", "message": "RAG System Backend is running"}

@app.get("/books", response_model=List[BookResponse])
def list_books(db: Session = Depends(get_db)):
    logger.info("Listing all books")
    return db.query(models.Book).all()

@app.get("/stats", response_model=StatsResponse)
def get_stats(db: Session = Depends(get_db)):
    logger.info("Fetching system stats")
    try:
        total_books = db.query(models.Book).count()
        # Calculate total chunks (sum of chunk_count for all books)
        # Note: This is a simple sum from the metadata DB. 
        # For exact Qdrant count we'd query Qdrant, but this is faster and sufficient.
        books = db.query(models.Book).all()
        total_chunks = sum(book.chunk_count for book in books if book.chunk_count)
        
        # Check Qdrant connectivity
        try:
            vector_store.client.get_collections()
            vector_db_status = "connected"
        except Exception:
            vector_db_status = "disconnected"
            
        return {
            "total_books": total_books,
            "total_chunks": total_chunks,
            "vector_db_status": vector_db_status,
            "system_health": "healthy" if vector_db_status == "connected" else "degraded"
        }
    except Exception as e:
        logger.error(f"Error fetching stats: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/books")
def add_book(book: BookCreate, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    logger.info(f"Adding book: {book.filename}")
    # Check if file exists
    file_path = os.path.join(os.getenv("PG19_DATASET_PATH", "./pg19_data"), book.filename)
    if not os.path.exists(file_path):
        logger.warning(f"File not found: {book.filename}")
        raise HTTPException(status_code=404, detail=f"File {book.filename} not found in dataset path")

    db_book = models.Book(
        filename=book.filename,
        title=book.title,
        author=book.author,
        status=models.ProcessingStatus.PENDING
    )
    db.add(db_book)
    db.commit()
    db.refresh(db_book)
    
    # Trigger background processing
    background_tasks.add_task(ingestion.process_book, db_book.id, db)
    
    return db_book

@app.post("/upload")
async def upload_book(
    file: UploadFile = File(...),
    background_tasks: BackgroundTasks = BackgroundTasks(),
    db: Session = Depends(get_db)
):
    logger.info(f"Uploading file: {file.filename}")
    # Save file
    dataset_path = os.getenv("PG19_DATASET_PATH", "./pg19_data")
    os.makedirs(dataset_path, exist_ok=True)
    file_path = os.path.join(dataset_path, file.filename)
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    # Read first few lines for metadata extraction (optimistic)
    with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
        header_content = f.read(2048) # Read first 2KB
        
    metadata = ingestion.extract_metadata(header_content)
    
    # Create Book record
    db_book = models.Book(
        filename=file.filename,
        title=metadata.get("title", "Unknown Title"),
        author=metadata.get("author", "Unknown Author"),
        status=models.ProcessingStatus.PENDING
    )
    db.add(db_book)
    db.commit()
    db.refresh(db_book)
    
    # Trigger background processing
    background_tasks.add_task(ingestion.process_book, db_book.id, db)
    
    return db_book

@app.post("/chat", response_model=ChatResponse)
def chat(request: ChatRequest):
    logger.info(f"Chat request received: {request.message[:50]}...")
    result = rag.query_rag(request.message)
    import uuid
    message_id = str(uuid.uuid4())
    return {
        "response": result["llm_response"],
        "observability": result,
        "message_id": message_id
    }

@app.post("/feedback")
def submit_feedback(feedback: FeedbackRequest, db: Session = Depends(get_db)):
    logger.info(f"Feedback received for message {feedback.message_id}: {feedback.score}")
    db_feedback = models.Feedback(
        message_id=feedback.message_id,
        score=feedback.score,
        comment=feedback.comment
    )
    db.add(db_feedback)
    db.commit()
    return {"status": "received"}

@app.post("/evaluate")
def evaluate_response(req: EvalRequest, db: Session = Depends(get_db)):
    logger.info(f"Evaluation requested for message {req.message_id}")
    # Run evaluations
    faithfulness = evals.evaluate_faithfulness(req.context, req.answer)
    relevance = evals.evaluate_relevance(req.query, req.answer)
    completeness = evals.evaluate_completeness(req.query, req.answer)
    
    # Store results
    eval_f = models.Evaluation(
        message_id=req.message_id,
        metric_name="faithfulness",
        score=int(faithfulness.get("score", 0) * 100),
        details=faithfulness.get("reason", "")
    )
    eval_r = models.Evaluation(
        message_id=req.message_id,
        metric_name="relevance",
        score=int(relevance.get("score", 0) * 100),
        details=relevance.get("reason", "")
    )
    eval_c = models.Evaluation(
        message_id=req.message_id,
        metric_name="completeness",
        score=int(completeness.get("score", 0) * 100),
        details=completeness.get("reason", "")
    )
    
    db.add(eval_f)
    db.add(eval_r)
    db.add(eval_c)
    db.commit()
    
    return {
        "faithfulness": faithfulness,
        "relevance": relevance,
        "completeness": completeness
    }

