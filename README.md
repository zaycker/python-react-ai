# Legal Document Analysis Platform

Full-stack development setup with:
- Backend: FastAPI (Python) for document upload, text extraction (PDF/DOCX), metadata storage, and mocked LLM analysis
- Frontend: React + TypeScript (Vite) with file upload and dashboard
- Database: PostgreSQL (document metadata and extracted content)
- Docker: docker-compose for dev environment (db, backend with auto-reload, frontend dev server)

## Quick start (Docker)

Prerequisites: Docker Desktop

1. Copy environment example files (optional override):

```
cp backend/.env.example backend/.env
```

2. Start services:

```
docker compose up --build
```

Services:
- Frontend: http://localhost:5173
- Backend API docs: http://localhost:8000/docs
- PostgreSQL: localhost:5432

## Backend (FastAPI)

- API base path: /api
- Endpoints:
  - POST /api/documents (multipart): upload and extract text
  - GET /api/documents: list documents
  - GET /api/documents/{id}: document details
  - GET /api/documents/{id}/content: extracted text (dev)
  - POST /api/analyze: mocked LLM analysis for a document and question

Environment variables:
- DATABASE_URL (default: postgresql+psycopg2://postgres:postgres@db:5432/legaldb)
- STORAGE_DIR (default: /app/storage)

Run locally without Docker:

```
python -m venv .venv
. .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r backend/requirements.txt
uvicorn app.main:app --app-dir backend --reload --host 0.0.0.0 --port 8000
```

## Frontend (React + Vite)

Dev server (outside Docker):

```
cd frontend
npm install
npm run dev
```

Set API URL with env var:
- .env.development: VITE_API_BASE_URL=http://localhost:8000

## Project structure

- backend/ — FastAPI app and services
- frontend/ — React TS app (Vite)
- docker-compose.yml — dev stack

## Tests

- Backend: minimal pytest for text extraction

Run tests locally:

```
pip install -r backend/requirements-dev.txt
pytest -q
```

## Notes

- LLM integration is mocked; replace app/services/llm.py with real provider later.
- For larger files, consider background processing and object storage.

