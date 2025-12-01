import os
import re
import logging
from sqlalchemy.orm import Session
from . import models, database, vector_store
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_core.documents import Document

logger = logging.getLogger("rag_app")

def extract_metadata(content: str):
    """Extracts metadata from the file header."""
    logger.debug("Extracting metadata from content header")
    metadata = {}
    
    title_match = re.search(r"^Title:\s*(.+)$", content, re.MULTILINE)
    if title_match:
        metadata["title"] = title_match.group(1).strip()
        
    author_match = re.search(r"^Authors?:\s*(.+)$", content, re.MULTILINE)
    if author_match:
        metadata["author"] = author_match.group(1).strip()

    return metadata

def process_book(book_id: int, db: Session):
    logger.info(f"Starting processing for book ID: {book_id}")
    book = db.query(models.Book).filter(models.Book.id == book_id).first()
    if not book:
        logger.error(f"Book ID {book_id} not found")
        return

    try:
        book.status = models.ProcessingStatus.PROCESSING
        db.commit()
        
        # Load file
        file_path = os.path.join(os.getenv("PG19_DATASET_PATH", "./pg19_data"), book.filename)
        logger.info(f"Reading file: {file_path}")
        with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
            full_content = f.read()

        # Extract metadata if missing
        if not book.title or not book.author:
            logger.info("Metadata missing, attempting extraction")
            extracted = extract_metadata(full_content)
            if not book.title and "title" in extracted:
                book.title = extracted["title"]
            if not book.author and "author" in extracted:
                book.author = extracted["author"]
            db.commit()

        # Clean content (remove header)
        delimiter = "*** START OF PG19 BOOK ***"
        if delimiter in full_content:
            content_to_process = full_content.split(delimiter)[1]
        else:
            content_to_process = full_content

        # Create Document object
        documents = [Document(page_content=content_to_process, metadata={"source": file_path})]
        
        # Split text
        logger.info("Splitting text into chunks")
        text_splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=200)
        splits = text_splitter.split_documents(documents)
        logger.info(f"Created {len(splits)} chunks")
        
        # Add metadata to chunks
        for chunk in splits:
            chunk.metadata["book_id"] = book_id
            chunk.metadata["title"] = book.title
            chunk.metadata["author"] = book.author

        # Store in Vector DB
        logger.info("Adding chunks to Vector DB")
        vector_db = vector_store.get_vector_store()
        vector_db.add_documents(splits)

        # Update status
        book.status = models.ProcessingStatus.COMPLETED
        book.chunk_count = len(splits)
        db.commit()
        logger.info(f"Book processing completed for ID: {book_id}")

    except Exception as e:
        logger.error(f"Error processing book {book_id}: {e}")
        book.status = models.ProcessingStatus.FAILED
        book.error_message = str(e)
        db.commit()
