import os
from qdrant_client import QdrantClient
from qdrant_client.http import models
from langchain_community.embeddings import HuggingFaceEmbeddings
from langchain_qdrant import QdrantVectorStore
import logging

logger = logging.getLogger("rag_app")

QDRANT_URL = os.getenv("QDRANT_URL", "http://localhost:6333")
COLLECTION_NAME = "pg19_books"

# Initialize Qdrant Client
client = QdrantClient(url=QDRANT_URL)



# Initialize Embeddings (using a lightweight local model for speed)
embeddings = HuggingFaceEmbeddings(model_name="all-MiniLM-L6-v2")

def init_vector_db():
    logger.info(f"Initializing Vector DB at {QDRANT_URL}")
    try:
        client.get_collection(COLLECTION_NAME)
        logger.info(f"Collection '{COLLECTION_NAME}' exists")
    except Exception:
        logger.info(f"Creating collection '{COLLECTION_NAME}'")
        client.create_collection(
            collection_name=COLLECTION_NAME,
            vectors_config=models.VectorParams(size=384, distance=models.Distance.COSINE),
        )

def get_vector_store():
    return QdrantVectorStore(
        client=client,
        collection_name=COLLECTION_NAME,
        embedding=embeddings,
    )
