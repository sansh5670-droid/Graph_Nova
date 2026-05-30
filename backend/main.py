from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

load_dotenv()

from database import Base, engine
from routes import auth, trades, stats, ai, market, strategies, journals, imports, brokers, settings, checklist, referral, payment

Base.metadata.create_all(bind=engine)

# ── Safe column migrations (ADD IF NOT EXISTS) ────────────────
def _run_migrations():
    migrations = [
        "ALTER TABLE strategies ADD COLUMN IF NOT EXISTS status VARCHAR DEFAULT 'Active'",
        "ALTER TABLE strategies ADD COLUMN IF NOT EXISTS playbook JSON",
    ]
    with engine.connect() as conn:
        for sql in migrations:
            try:
                conn.execute(__import__('sqlalchemy').text(sql))
                conn.commit()
            except Exception:
                pass

_run_migrations()

app = FastAPI(title="GraphNova API", description="AI-Powered Trading Journal", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:3000",
        "https://graph-nova.vercel.app",
        "https://graphnova.co.in",
        "https://www.graphnova.co.in",
    ],
    allow_credentials=True, allow_methods=["*"], allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(trades.router)
app.include_router(stats.router)
app.include_router(ai.router)
app.include_router(market.router)
app.include_router(strategies.router)
app.include_router(journals.router)
app.include_router(imports.router)
app.include_router(brokers.router)
app.include_router(settings.router)
app.include_router(checklist.router)
app.include_router(referral.router)
app.include_router(payment.router)

@app.get("/")
def root():
    return {"message": "GraphNova API", "version": "1.0.0"}
