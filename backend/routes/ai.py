from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from datetime import date
import json
import os

from database import get_db
from models import Trade, MorningBrief, MorningBriefCreate, MorningBriefResponse, Strategy, User
from routes.auth import get_current_user
from routes.trades import calculate_pnl, get_outcome
from groq import Groq

router = APIRouter(prefix="/ai", tags=["ai"])
MODEL = "llama-3.3-70b-versatile"

def get_client():
    return Groq(api_key=os.getenv("GROQ_API_KEY"))

def chat(messages: list, json_mode: bool = False) -> str:
    client = get_client()
    kwargs = {"model": MODEL, "messages": messages, "max_tokens": 1024}
    if json_mode:
        kwargs["response_format"] = {"type": "json_object"}
    return client.chat.completions.create(**kwargs).choices[0].message.content

@router.post("/morning-brief", response_model=MorningBriefResponse)
def create_morning_brief(data: MorningBriefCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    today = data.date or date.today()
    summary = chat([
        {"role": "system", "content": "You are a trading coach. Give a 3-4 bullet coaching summary. Be direct, challenge biases. Use '•' bullets."},
        {"role": "user", "content": f"My trading plan:\n{data.plan}"},
    ])
    existing = db.query(MorningBrief).filter(MorningBrief.user_id == current_user.id, MorningBrief.date == today).first()
    if existing:
        existing.plan = data.plan; existing.ai_summary = summary
        db.commit(); db.refresh(existing); return existing
    brief = MorningBrief(user_id=current_user.id, date=today, plan=data.plan, ai_summary=summary)
    db.add(brief); db.commit(); db.refresh(brief); return brief

@router.get("/morning-brief", response_model=MorningBriefResponse)
def get_morning_brief(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    brief = db.query(MorningBrief).filter(MorningBrief.user_id == current_user.id, MorningBrief.date == date.today()).first()
    if not brief: raise HTTPException(404, "No brief for today")
    return brief

@router.post("/debrief")
def create_debrief(journal_id: Optional[int] = None, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    today = date.today()
    q = db.query(Trade).filter(Trade.user_id == current_user.id, Trade.date == today)
    if journal_id: q = q.filter(Trade.journal_id == journal_id)
    trades = q.all()
    if not trades: raise HTTPException(400, "No trades logged today")
    brief = db.query(MorningBrief).filter(MorningBrief.user_id == current_user.id, MorningBrief.date == today).first()
    trade_summary = "\n".join([f"- {t.instrument} {t.direction} | Entry:{t.entry_price} Exit:{t.exit_price} | P&L:₹{t.pnl} | Strategy:{t.strategy or 'N/A'} | Emotion:{t.emotion or 'N/A'} | Rule break:{t.rule_violation or 'None'}" for t in trades])
    response = chat([
        {"role": "system", "content": "You are a trading coach. Analyze the trader's day. Structure: What went well, What to improve, Key takeaway. Be concise."},
        {"role": "user", "content": f"Morning plan:\n{brief.plan if brief else 'None recorded.'}\n\nTrades:\n{trade_summary}"},
    ])
    return {"debrief": response, "trade_count": len(trades), "total_pnl": round(sum(t.pnl for t in trades), 2)}

class LogTradeRequest(BaseModel):
    answers: dict
    journal_id: Optional[int] = None

@router.post("/log-trade")
def log_trade_with_ai(data: LogTradeRequest, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    strategies = db.query(Strategy).filter(Strategy.user_id == current_user.id).all()
    strategy_ctx = ""
    if strategies:
        names = ", ".join(s.name for s in strategies)
        strategy_ctx = f"\n\nUser's saved strategies: {names}.\nFor the 'strategy' field, use the closest matching name from this list if it matches. Otherwise use their description."

    today = date.today().isoformat()
    prompt = f"""Parse these trade answers into a JSON object with EXACTLY these fields:
date (YYYY-MM-DD — ALWAYS use today "{today}" if the date is not explicitly mentioned),
instrument (string uppercase), trade_type (intraday or swing),
direction (long or short), entry_price (number), exit_price (number), quantity (number),
strategy (string or null), emotion (string or null),
rule_violation (string or null — use null if the answer is "none" or "None"),
notes (null).
{strategy_ctx}
Return ONLY valid JSON. Never return "Unknown" for any field — use null or the default value instead.

Answers: {json.dumps(data.answers)}
Today's date: {today}"""

    raw = chat([
        {"role": "system", "content": "You are a trade parser. Return only valid JSON with no markdown."},
        {"role": "user", "content": prompt},
    ], json_mode=True).strip()

    if raw.startswith("```"):
        raw = raw.split("```")[1]
        if raw.startswith("json"): raw = raw[4:]
    raw = raw.strip()

    try:
        parsed = json.loads(raw)
    except json.JSONDecodeError:
        raise HTTPException(500, "AI returned invalid JSON")

    # Safely parse the date — fall back to today if AI returned "Unknown" or garbage
    raw_date = parsed.get("date")
    try:
        from datetime import datetime
        trade_date = datetime.strptime(str(raw_date), "%Y-%m-%d").date() if raw_date and str(raw_date).lower() not in ("unknown", "null", "none", "") else date.today()
    except (ValueError, TypeError):
        trade_date = date.today()

    pnl = calculate_pnl(parsed["direction"], parsed["entry_price"], parsed["exit_price"], parsed["quantity"])
    trade = Trade(
        user_id=current_user.id, journal_id=data.journal_id,
        date=trade_date, instrument=parsed["instrument"],
        trade_type=parsed.get("trade_type", "intraday"), direction=parsed["direction"],
        entry_price=parsed["entry_price"], exit_price=parsed["exit_price"], quantity=parsed["quantity"],
        pnl=round(pnl, 2), strategy=parsed.get("strategy"), outcome=get_outcome(pnl),
        emotion=parsed.get("emotion"), rule_violation=parsed.get("rule_violation"), notes=parsed.get("notes"),
    )
    db.add(trade); db.commit(); db.refresh(trade)
    return {"id": trade.id, "instrument": trade.instrument, "direction": trade.direction, "pnl": trade.pnl, "outcome": trade.outcome, "entry_price": trade.entry_price, "exit_price": trade.exit_price, "quantity": trade.quantity, "strategy": trade.strategy, "journal_id": trade.journal_id}

@router.post("/analyze-patterns")
def analyze_patterns(journal_id: Optional[int] = None, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    q = db.query(Trade).filter(Trade.user_id == current_user.id)
    if journal_id: q = q.filter(Trade.journal_id == journal_id)
    trades = q.order_by(Trade.date.desc()).limit(50).all()
    if len(trades) < 5: raise HTTPException(400, "Need at least 5 trades for analysis")
    summary = "\n".join([f"{t.date}|{t.instrument} {t.direction}|₹{t.pnl}|{t.strategy or 'N/A'}|{t.emotion or 'N/A'}" for t in trades])
    response = chat([
        {"role": "system", "content": "Trading coach analyzing patterns. Identify: best setup, worst pattern, psychological tendencies, one actionable improvement. Be specific with numbers."},
        {"role": "user", "content": f"Last {len(trades)} trades:\n{summary}"},
    ])
    return {"analysis": response, "trades_analyzed": len(trades)}
