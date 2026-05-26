# DocuMind

> A RAG-based document intelligence platform. Upload PDFs, ask questions in natural language, and get accurate answers grounded in your documents — with page-level citations and streaming responses.

DocuMind is a self-contained, production-style implementation of Retrieval-Augmented Generation. It pairs a FastAPI backend (LangChain + Chroma + Google Gemini) with a polished React frontend that streams answers token-by-token.

---

## Features

- **Multi-document chat** — upload many PDFs and scope each conversation to all of them or a subset.
- **Streaming answers** — token-level streaming over Server-Sent Events.
- **Grounded with citations** — every answer cites source chunks with filename, page number, and a snippet. The model is explicitly instructed to refuse when the answer isn't in the documents.
- **Persistent conversation history** — sessions and messages saved in SQLite; resume any prior chat.
- **Async ingestion pipeline** — uploads are queued, parsed, chunked, embedded, and stored without blocking the API.
- **Polished, opinionated UI** — editorial design (warm neutrals, serif display), responsive layout, drag-and-drop upload, inline citation chips, dark code blocks, dotted streaming caret.
- **One-command deploy** — Docker Compose brings up backend, frontend (nginx), and persistent storage.

---

## Tech stack

| Layer        | Choice                                            | Why                                                          |
|--------------|---------------------------------------------------|--------------------------------------------------------------|
| Backend      | **FastAPI** + Uvicorn + SQLAlchemy (async)        | Native async, great DX, first-class SSE support              |
| RAG          | **LangChain** (`langchain`, `langchain-google-genai`, `langchain-chroma`) | Composable retrieval + streaming chains             |
| Vector DB    | **ChromaDB** (persistent, local)                  | Zero external services; portable across dev/prod             |
| Embeddings   | **Google `text-embedding-004`**                   | Free tier, paired with Gemini for consistency                |
| LLM          | **Google `gemini-2.0-flash`**                     | Fast, free tier, supports streaming                          |
| PDF parsing  | **PyMuPDF**                                       | Fast, accurate, layout-aware                                 |
| Metadata DB  | **SQLite** (`aiosqlite`)                          | File-based, zero ops; swap for Postgres in production        |
| Frontend     | **React 18** + **Vite** + **TailwindCSS**         | Fast dev loop, modern build                                  |
| Streaming    | `@microsoft/fetch-event-source`                   | Works with `POST` SSE (browser EventSource cannot)           |
| Markdown     | `react-markdown` + `remark-gfm` + `rehype-raw`    | GitHub-flavored markdown with inline citation chips          |
| Deploy       | **Docker Compose** (backend + nginx)              | Single-command, works anywhere                               |

---

## Project structure

```
DocuMind/
├── backend/
│   ├── app/
│   │   ├── main.py                # FastAPI entry, CORS, lifespan
│   │   ├── config.py              # Pydantic settings from .env
│   │   ├── schemas.py             # Pydantic request/response models
│   │   ├── api/
│   │   │   ├── documents.py       # Upload (async ingest), list, delete PDFs
│   │   │   ├── chat.py            # Streaming SSE chat endpoint
│   │   │   └── conversations.py   # CRUD chat sessions + message history
│   │   ├── core/
│   │   │   ├── loader.py          # PDF → page docs → chunks (PyMuPDF + splitter)
│   │   │   ├── embeddings.py      # Gemini embeddings singleton
│   │   │   ├── vectorstore.py     # Chroma collection w/ metadata filtering
│   │   │   ├── llm.py             # Gemini chat model singleton
│   │   │   └── rag.py             # Retrieval + prompt + streaming generator
│   │   └── db/
│   │       ├── database.py        # SQLAlchemy async engine + session
│   │       └── models.py          # Document, Conversation, Message
│   ├── data/                      # uploads + chroma + sqlite (gitignored)
│   ├── requirements.txt
│   ├── .env.example
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── main.jsx, App.jsx, index.css
│   │   ├── api/client.js          # fetch + SSE client
│   │   ├── hooks/useChat.js       # streaming hook with abort support
│   │   └── components/
│   │       ├── Sidebar.jsx              # Brand, new chat, docs, conversations
│   │       ├── DocumentUpload.jsx       # Drag-and-drop upload w/ progress
│   │       ├── DocumentList.jsx         # Per-doc checkboxes + status pills
│   │       ├── ConversationList.jsx     # History w/ inline delete
│   │       ├── ChatPanel.jsx            # Scope header, message list, input
│   │       ├── MessageList.jsx          # Suggestions + message stream
│   │       ├── MessageBubble.jsx        # Markdown + citation chips + caret
│   │       ├── SourceCitation.jsx       # Collapsible source viewer
│   │       ├── ChatInput.jsx            # Auto-grow textarea, send/stop
│   │       └── EmptyState.jsx           # Landing screen
│   ├── index.html, package.json, vite.config.js, tailwind.config.js
│   ├── nginx.conf
│   └── Dockerfile
├── docker-compose.yml
├── .env.example
├── .gitignore
└── README.md
```

---

## How the RAG pipeline works

1. **Upload** — `POST /api/documents` streams the PDF to disk, registers a row in SQLite with `status=pending`, and schedules a background task.
2. **Ingest** — `_ingest_document` runs PyMuPDF to extract text per page, splits with `RecursiveCharacterTextSplitter` (1000 / 150 overlap by default), and writes embeddings to Chroma. Each chunk carries `document_id`, `filename`, and `page` metadata.
3. **Ask** — `POST /api/chat` looks up the conversation, persists the user message, and streams `stream_answer`:
   - Retrieves top-K (default 5) chunks via similarity search, optionally filtered by `document_ids`.
   - Emits a `sources` SSE event with snippets + page numbers.
   - Builds a chat-history-aware prompt (last 4 turns), runs `llm.astream()`, and emits `token` events.
   - On completion, persists the full assistant message + sources to SQLite.
4. **Render** — the frontend streams tokens into a markdown view, replacing `[^N]` markers with clickable citation chips, and lazy-expands the full source list on demand.

The system prompt enforces grounding: the model is told to answer **only** from the provided context and to say "I couldn't find that in the provided documents." otherwise.

---

## Quick start (local development)

### Prerequisites
- Python **3.11+** (3.12 recommended)
- Node **20+**
- A Google AI Studio API key — [get one here](https://aistudio.google.com/app/apikey) (free tier is plenty)

### 1) Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate           # Windows: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
cp .env.example .env                 # then edit .env and paste your key
uvicorn app.main:app --reload --port 8000
```

The API is now live at <http://localhost:8000> and OpenAPI docs at <http://localhost:8000/docs>.

### 2) Frontend

```bash
cd frontend
npm install
npm run dev
```

Open <http://localhost:5173>. Vite proxies `/api/*` to the backend automatically.

---

## Deploy with Docker

The simplest path to production:

```bash
cp .env.example .env                 # paste your GOOGLE_API_KEY
docker compose up --build -d
```

Then open <http://localhost:8080>. The backend is private to the compose network; nginx serves the SPA and proxies `/api/*` (including SSE) to it. A named volume (`documind-data`) persists uploads, the Chroma index, and the SQLite metadata DB across restarts.

To tear down (keeping data):

```bash
docker compose down
```

To wipe data too:

```bash
docker compose down -v
```

---

## API reference

All routes are prefixed with `/api`.

| Method | Path                                       | Purpose                                           |
|--------|--------------------------------------------|---------------------------------------------------|
| GET    | `/health`                                  | Health probe                                      |
| GET    | `/documents`                               | List documents with status                        |
| POST   | `/documents` (multipart)                   | Upload a PDF; returns immediately, ingest runs async |
| DELETE | `/documents/{id}`                          | Delete a document + its chunks + its file         |
| GET    | `/conversations`                           | List conversations                                |
| POST   | `/conversations`                           | Create a new conversation                         |
| GET    | `/conversations/{id}/messages`             | Get full message history                          |
| DELETE | `/conversations/{id}`                      | Delete a conversation                             |
| POST   | `/chat`                                    | Stream an answer over SSE                         |

### SSE event stream (`POST /api/chat`)

```
event: sources
data: [{ "document_id": "...", "filename": "paper.pdf", "page": 4, "snippet": "..." }, ...]

event: token
data: The

event: token
data:  paper

... (many)

event: done
data:
```

Errors emit `event: error` with a string payload and terminate the stream.

---

## Configuration

All settings are environment variables. See [`backend/.env.example`](backend/.env.example) for the full list.

| Variable           | Default                                  | Purpose                                       |
|--------------------|------------------------------------------|-----------------------------------------------|
| `GOOGLE_API_KEY`   | _required_                               | Gemini + embeddings API key                   |
| `LLM_MODEL`        | `gemini-2.0-flash`                       | Any Gemini chat model                         |
| `EMBEDDING_MODEL`  | `models/text-embedding-004`              | Gemini embedding model                        |
| `CHUNK_SIZE`       | `1000`                                   | Character chunk size                          |
| `CHUNK_OVERLAP`    | `150`                                    | Overlap between chunks                        |
| `TOP_K`            | `5`                                      | Chunks retrieved per question                 |
| `MAX_UPLOAD_MB`    | `25`                                     | Per-file size cap                             |
| `CORS_ORIGINS`     | `http://localhost:5173,...`              | Comma-separated allowed origins               |
| `UPLOAD_DIR`       | `./data/uploads`                         | Where PDFs live                               |
| `CHROMA_DIR`       | `./data/chroma`                          | Where the vector index persists               |
| `DATABASE_URL`     | `sqlite+aiosqlite:///./data/documind.db` | Swap for Postgres in production               |

---

## Design choices and tradeoffs

- **Chroma over Pinecone/Weaviate** — zero-dependency, file-based, perfect for a portfolio project and small-to-medium deployments. Swap-friendly: `app/core/vectorstore.py` is the only file that touches the DB.
- **Gemini over OpenAI** — free tier requires no credit card, and `text-embedding-004` is among the highest-rated free embeddings. Switching providers requires only changing `llm.py` and `embeddings.py`.
- **SQLite over Postgres** — for a single-node deployment, SQLite + `aiosqlite` is honest, fast, and zero-ops. `DATABASE_URL` makes Postgres a one-line change.
- **SSE over WebSockets** — chat streaming is one-way (server → client). SSE is simpler, works through proxies, and degrades gracefully.
- **Background tasks over Celery/RQ** — ingestion is CPU-bound but rarely concurrent in a single-user app. FastAPI background tasks keep ops to zero. For multi-tenant scale, swap in a real queue.
- **Per-conversation message history in the prompt** — last 4 turns are included so follow-ups ("what about page 12?") work. Older turns are dropped; longer-context memory would benefit from a summarisation step.

---

## What's not in scope (and would be next)

- Multi-user auth (currently single-user / single-tenant)
- Document re-embedding when chunking config changes
- Hybrid search (BM25 + dense) for better recall on rare terms
- Re-rankers (Cohere Rerank, BGE-reranker) for higher answer precision
- Observability (LangSmith / OpenTelemetry traces) for prompt debugging
- File types beyond PDF (.docx, .md, .html, .pptx)

---

## License

MIT — build whatever you want with it.
