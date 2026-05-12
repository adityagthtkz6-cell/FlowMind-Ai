# FlowMind AI

AI-powered workflow automation SaaS platform. Build, automate, and scale business processes with drag-and-drop workflows and AI agents.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | FastAPI, SQLAlchemy (async), PostgreSQL, Redis |
| Frontend | Next.js 15, TailwindCSS, Zustand, React Flow |
| AI | OpenAI GPT-4o / Anthropic Claude |
| Auth | JWT (access + refresh tokens) |
| Deployment | Docker + Docker Compose |

## Quick Start

### Prerequisites
- Docker Desktop (required for database + Redis)
- Node.js 20+ / Python 3.12+

---

### Option A — Full Docker Stack (Recommended)

```bash
# 1. Copy and configure backend env
cp backend/.env.example backend/.env
# Edit backend/.env — add OPENROUTER_API_KEY, RESEND_API_KEY, etc.

# 2. Build and start everything
docker compose up --build
```

- **Frontend**: http://localhost:3000  
- **Backend API**: http://localhost:8000  
- **API Docs**: http://localhost:8000/api/docs

---

### Option B — Local Development (Hot Reload)

**Step 1 — Start PostgreSQL + Redis via Docker:**
```bash
docker compose -f docker-compose.dev.yml up -d
```

**Step 2 — Backend:**
```bash
cd backend

# Windows
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt

# Copy and edit env (DB credentials already match dev compose)
cp .env.example .env
# Add your OPENROUTER_API_KEY to .env

uvicorn main:app --reload --port 8000
```
> Tables are auto-created on first start via `init_db()`.

**Step 3 — Frontend:**
```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3000

## Project Structure

```
FlowMind AI/
├── backend/
│   ├── api/            # FastAPI route handlers
│   ├── core/           # Config, security, database
│   ├── models/         # SQLAlchemy models
│   ├── schemas/        # Pydantic schemas
│   ├── services/       # Business logic
│   ├── workers/        # Background tasks
│   ├── main.py         # App entrypoint
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── app/        # Next.js App Router pages
│   │   ├── components/ # Reusable UI components
│   │   ├── lib/        # API client, utilities
│   │   └── stores/     # Zustand state stores
│   └── Dockerfile
├── docker-compose.yml
└── README.md
```

## Features

- **Workflow Builder** — Drag-and-drop visual editor with 11+ node types
- **AI Agents** — Claude & GPT-4o powered automation nodes
- **50+ Integrations** — HTTP, Email, WhatsApp, Google Sheets, Databases
- **Templates** — Pre-built workflow templates by category
- **Analytics** — Execution history, success rates, charts
- **Team Management** — Multi-user workspaces with role-based access
- **JWT Auth** — Secure access + refresh token rotation

## Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | ✅ | PostgreSQL asyncpg connection string |
| `REDIS_URL` | ✅ | Redis connection string |
| `SECRET_KEY` | ✅ | JWT signing secret (`openssl rand -hex 32`) |
| `OPENROUTER_API_KEY` | ✅ | API key from https://openrouter.ai |
| `RESEND_API_KEY` | optional | Email delivery (https://resend.com) |
| `WHATSAPP_ACCESS_TOKEN` | optional | Meta WhatsApp Cloud API token |
| `SUPABASE_URL` | optional | If using Supabase instead of local DB |

### Frontend (`frontend/.env.local`)

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_API_URL` | Backend API base URL |

## API Reference

Interactive Swagger docs available at `http://localhost:8000/api/docs` when the backend is running.

Key endpoint groups:
- `POST /api/v1/auth/signup` — Create account
- `POST /api/v1/auth/login` — Login
- `GET/POST /api/v1/workflows` — Manage workflows
- `POST /api/v1/workflows/{id}/execute` — Run workflow
- `GET /api/v1/analytics/overview` — Dashboard stats
- `GET /api/v1/templates` — Browse templates
- `POST /api/v1/ai/suggest-workflow` — AI-generate a workflow

## License

MIT
