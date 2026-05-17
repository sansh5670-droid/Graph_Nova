# GraphNova — Trade Smarter. Log Better.

AI-powered trading journal for Indian markets. Built with FastAPI, React, and Claude.

## Features

- **Conversational trade logging** — 9 questions, under 30 seconds, AI-parsed into structured data
- **Morning brief** — Write your plan, get an AI coach summary
- **End-of-day debrief** — AI compares your plan vs execution
- **Analytics dashboard** — Equity curve, win rate, P&L by instrument/strategy/emotion/day
- **Pattern analysis** — AI identifies your best and worst trading patterns

## Setup

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt

cp .env.example .env
# Edit .env and add your ANTHROPIC_API_KEY and a SECRET_KEY

uvicorn main:app --reload
```

API runs at `http://localhost:8000`. Docs at `http://localhost:8000/docs`.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

App runs at `http://localhost:5173`.

## Environment Variables

| Variable | Description |
|----------|-------------|
| `ANTHROPIC_API_KEY` | Your Anthropic API key |
| `SECRET_KEY` | JWT signing secret (use a long random string) |
| `DATABASE_URL` | SQLite path (default: `sqlite:///./graphnova.db`) |

## Tech Stack

- **Backend:** FastAPI, SQLAlchemy (SQLite), python-jose (JWT), passlib (bcrypt)
- **AI:** Anthropic Claude (`claude-sonnet-4-6`)
- **Frontend:** React 18, Vite, React Router v6, Axios
- **Charts:** Plotly.js via react-plotly.js
- **Styling:** Pure CSS custom properties, dark mode only

## Project Structure

```
.
├── backend/
│   ├── main.py              # FastAPI app, CORS, router setup
│   ├── database.py          # SQLAlchemy engine + session
│   ├── models.py            # DB models + Pydantic schemas
│   ├── requirements.txt
│   ├── .env.example
│   └── routes/
│       ├── auth.py          # JWT signup/login/me
│       ├── trades.py        # CRUD + P&L calculation
│       ├── stats.py         # Analytics endpoints
│       └── ai.py            # Claude integration
└── frontend/
    ├── index.html
    ├── vite.config.js
    ├── package.json
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── api.js           # Axios instance + interceptors
        ├── index.css
        └── components/
            ├── Login.jsx
            ├── Navbar.jsx
            ├── Dashboard.jsx
            ├── TradeLogger.jsx
            ├── Analytics.jsx
            ├── MorningBrief.jsx
            └── Debrief.jsx
```
