import os
import requests
from typing import List, Dict, Any
from . import vector_store

LLM_BASE_URL = os.getenv("LLM_BASE_URL", "http://host.docker.internal:11434")
LLM_MODEL = os.getenv("LLM_MODEL", "llama3")

import time
import logging

logger = logging.getLogger("rag_app")

def query_rag(query_text: str) -> Dict[str, Any]:
    logger.info(f"Processing RAG query: {query_text}")
    start_time = time.time()
    
    # 1. Embed Query
    logger.debug("Generating query embedding")
    t0 = time.time()
    vector_db = vector_store.get_vector_store()
    query_embedding = vector_db.embeddings.embed_query(query_text)
    embedding_time = time.time() - t0
    
    # 2. Retrieve Context
    logger.debug("Retrieving context from Vector DB")
    t0 = time.time()
    docs = vector_db.similarity_search_by_vector(query_embedding, k=3)
    retrieval_time = time.time() - t0
    logger.info(f"Retrieved {len(docs)} documents")
    
    context_text = "\n\n".join([doc.page_content for doc in docs])
    retrieved_chunks = [
        {
            "content": doc.page_content,
            "metadata": doc.metadata,
            "score": 0.0 # Qdrant client wrapper might not return score easily in this call, can refine later
        }
        for doc in docs
    ]

    # 3. Construct Prompt
    system_prompt = "You are a helpful assistant. Use the following context to answer the question. If you cannot answer from the context, say so."
    user_prompt = f"Context:\n{context_text}\n\nQuestion: {query_text}"
    
    full_prompt = f"{system_prompt}\n\n{user_prompt}"

    # 4. Call Local LLM (Ollama API)
    logger.debug(f"Calling LLM: {LLM_MODEL}")
    t0 = time.time()
    payload = {
        "model": LLM_MODEL,
        "prompt": full_prompt,
        "stream": False
    }
    
    llm_response = ""
    try:
        response = requests.post(f"{LLM_BASE_URL}/api/generate", json=payload)
        response.raise_for_status()
        llm_response = response.json().get("response", "")
        logger.info("LLM response received")
    except Exception as e:
        logger.error(f"Error calling LLM: {e}")
        llm_response = f"Error calling LLM: {str(e)}"
    llm_time = time.time() - t0
    
    total_time = time.time() - start_time
    logger.info(f"RAG query completed in {total_time:.3f}s")

    # 5. Return Result with Observability Data
    return {
        "query": query_text,
        "query_embedding_sample": query_embedding[:5], # Show first 5 dims for UI
        "retrieved_chunks": retrieved_chunks,
        "full_prompt": full_prompt,
        "llm_response": llm_response,
        "latency": {
            "embedding": round(embedding_time, 3),
            "retrieval": round(retrieval_time, 3),
            "llm": round(llm_time, 3),
            "total": round(total_time, 3)
        }
    }
