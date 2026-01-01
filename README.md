# Product Story

> [!IMPORTANT]
> **Project Status: Incomplete**
> This project is currently on hold as MiniMax API credits have been depleted. Some features may not be fully functional or tested.

Transform "before → after" stories into engaging social media content using MiniMax APIs.

## Tech Stack

- **Frontend:** Next.js 16 + Tailwind CSS + Bun
- **Backend:** Python (FastAPI)
- **Deployment:** Railway

## Getting Started

### Prerequisites

- Bun (JavaScript runtime)
- uv (Python package manager)
- MiniMax API key

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/mutaician/product-story
cd product-story
```

2. **Set up backend**
```bash
cd backend
cp .env.example .env
# Edit .env and add your MINIMAX_API_KEY
uv sync
```

3. **Set up frontend**
```bash
cd ../frontend
cp .env.example .env.local
# Edit .env.local if needed
bun install
```

### Running Locally

**Backend:**
```bash
cd backend
uv run python main.py
```

**Frontend:**
```bash
cd frontend
bun dev
```

Visit:
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/docs

## Project Structure

```
product-story/
├── backend/           # FastAPI server
│   ├── api/          # API endpoints
│   ├── services/     # Business logic
│   ├── main.py       # Entry point
│   └── pyproject.toml
│
├── frontend/         # Next.js app
│   ├── src/
│   │   ├── app/      # App Router pages
│   │   ├── components/
│   │   └── lib/
│   └── package.json
│
└── README.md
```

## API Endpoints

- `POST /api/video/text2video` - Generate video from text
- `POST /api/image/generate` - Generate image
- `POST /api/music/generate` - Generate music
- `POST /api/text/caption` - Generate caption

## Deployment

1. Deploy backend to Railway
2. Deploy frontend to Vercel (or Railway)
3. Configure environment variables


