# Comprehensive RAG System

A production-ready Retrieval-Augmented Generation (RAG) system featuring a Next.js frontend, FastAPI backend, Qdrant vector search, and a complete Evaluation Framework.

![RAG System Dashboard](https://placehold.co/800x400?text=RAG+Dashboard+Preview)

## 🚀 Features

### Core RAG Capabilities
-   **Smart Ingestion**: Upload text files (e.g., PG19 books) with automatic metadata extraction (Title, Author).
-   **Advanced Retrieval**: Uses `langchain-qdrant` and `sentence-transformers` for semantic search.
-   **Local LLM Integration**: Fully compatible with local LLMs via Ollama (default: Llama 3).

### Observability & Evaluation
-   **RAG Inspector**: Visualize the entire pipeline:
    -   Query Embeddings
    -   Retrieved Chunks
    -   Full Prompt Construction
    -   Latency Breakdown (Embedding, Retrieval, LLM)
-   **Evaluation Framework**: Built-in LLM-as-a-Judge metrics:
    -   **Faithfulness**: Is the answer derived from the context?
    -   **Relevance**: Does the answer address the user's query?
    -   **Completeness**: Does the answer address *all* parts of the query?
-   **User Feedback**: Thumbs Up/Down feedback collection for dataset refinement.

### Modern UI/UX
-   **Dashboard**: Manage documents and view system stats.
-   **Chat Interface**: Real-time streaming-like experience with rich message bubbles.
-   **Observability Dashboard**: Track system health and metrics.

## 🛠️ Tech Stack

-   **Frontend**: Next.js 14, Tailwind CSS, Shadcn UI, Lucide Icons.
-   **Backend**: FastAPI, SQLAlchemy, Pydantic V2, LangChain.
-   **Database**: PostgreSQL (Metadata), Qdrant (Vectors).
-   **Infrastructure**: Docker & Docker Compose.

## 📋 Prerequisites

1.  **Docker & Docker Compose**: Ensure Docker Desktop is running.
2.  **Ollama**: Install [Ollama](https://ollama.com/) and pull the model:
    ```bash
    ollama pull llama3
    ```
    *Note: The system expects Ollama to be accessible at `http://host.docker.internal:11434`.*

## ⚡ Quick Start

1.  **Clone the repository**:
    ```bash
    git clone <repository-url>
    cd rag_comprehensive_example
    ```

2.  **Start the application**:
    ```bash
    docker-compose up --build
    ```

3.  **Access the App**:
    -   **Frontend**: [http://localhost:3000](http://localhost:3000)
    -   **Backend API**: [http://localhost:8000/docs](http://localhost:8000/docs)
    -   **Qdrant UI**: [http://localhost:6333/dashboard](http://localhost:6333/dashboard)

## 📖 Usage Guide

### 1. Ingest Documents
-   Go to the **Dashboard**.
-   Use the "Ingest New Document" card to upload a `.txt` file.
-   The system will automatically extract the Title and Author from the header and process the file in the background.

### 2. Chat & Inspect
-   Navigate to the **Chat** page.
-   Ask a question about your uploaded books.
-   Click on any assistant message to open the **RAG Inspector** panel on the right.
-   View the retrieved chunks, latency stats, and full prompt.

### 3. Evaluate Responses
-   In the RAG Inspector, click the **"Evaluate Response"** button.
-   The system will use the LLM to grade the response on Faithfulness, Relevance, and Completeness.
-   Review the scores and the detailed reasoning provided.

## 📂 Project Structure

```
├── backend/
│   ├── app/
│   │   ├── main.py          # API Endpoints
│   │   ├── rag.py           # RAG Pipeline Logic
│   │   ├── ingestion.py     # Document Processing
│   │   ├── evals.py         # LLM-as-a-Judge Logic
│   │   ├── models.py        # Database Models
│   │   └── ...
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── app/
│   │   ├── chat/page.tsx    # Chat Interface
│   │   ├── observability/   # Metrics Dashboard
│   │   └── ...
│   ├── components/          # Reusable UI Components
│   └── ...
├── docker-compose.yml
└── README.md
```

## 🔧 Configuration

Environment variables are managed in `docker-compose.yml`:

-   `LLM_BASE_URL`: URL for the LLM service (default: Ollama).
-   `QDRANT_URL`: URL for the Vector DB.
-   `DATABASE_URL`: PostgreSQL connection string.
-   `LOG_LEVEL`: Logging verbosity (INFO/DEBUG).

## 🤝 Contributing

1.  Fork the repository.
2.  Create a feature branch.
3.  Submit a Pull Request.

---
Built with ❤️ by Antigravity.
