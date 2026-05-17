from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import Optional
from collections import defaultdict
from database import get_db
from models import Trade, User
from routes.auth import get_current_user

router = APIRouter(prefix="/stats", tags=["stats"])
DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]

def _trades(db, user_id, journal_id=None):
    q = db.query(Trade).filter(Trade.user_id == user_id)
    if journal_id is not None:
        q = q.filter(Trade.journal_id == journal_id)
    return q.order_by(Trade.date.asc()).all()

@router.get("")
def get_overall_stats(journal_id: Optional[int] = Query(None), db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    trades = _trades(db, current_user.id, journal_id)
    if not trades:
        return {"total_trades": 0, "total_pnl": 0, "win_rate": 0, "avg_pnl": 0, "best_trade": 0, "worst_trade": 0, "current_streak": 0, "streak_type": None, "total_wins": 0, "total_losses": 0}
    total_pnl = sum(t.pnl for t in trades)
    wins = [t for t in trades if t.outcome == "win"]
    losses = [t for t in trades if t.outcome == "loss"]
    streak, streak_type = 0, None
    for t in reversed(trades):
        if t.outcome == "breakeven": continue
        if streak_type is None: streak_type = t.outcome
        if t.outcome == streak_type: streak += 1
        else: break
    return {"total_trades": len(trades), "total_pnl": round(total_pnl, 2), "win_rate": round(len(wins) / len(trades) * 100, 1), "avg_pnl": round(total_pnl / len(trades), 2), "best_trade": max(t.pnl for t in trades), "worst_trade": min(t.pnl for t in trades), "current_streak": streak, "streak_type": streak_type, "total_wins": len(wins), "total_losses": len(losses)}

@router.get("/instrument")
def get_stats_by_instrument(journal_id: Optional[int] = Query(None), db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    groups = defaultdict(list)
    for t in _trades(db, current_user.id, journal_id): groups[t.instrument].append(t)
    return sorted([{"instrument": k, "total_pnl": round(sum(t.pnl for t in v), 2), "total_trades": len(v), "win_rate": round(sum(1 for t in v if t.outcome=="win")/len(v)*100,1)} for k,v in groups.items()], key=lambda x: x["total_pnl"], reverse=True)

@router.get("/strategy")
def get_stats_by_strategy(journal_id: Optional[int] = Query(None), db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    groups = defaultdict(list)
    for t in _trades(db, current_user.id, journal_id): groups[t.strategy or "Untagged"].append(t)
    return sorted([{"strategy": k, "total_pnl": round(sum(t.pnl for t in v), 2), "total_trades": len(v), "win_rate": round(sum(1 for t in v if t.outcome=="win")/len(v)*100,1)} for k,v in groups.items()], key=lambda x: x["total_pnl"], reverse=True)

@router.get("/emotion")
def get_stats_by_emotion(journal_id: Optional[int] = Query(None), db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    groups = defaultdict(list)
    for t in _trades(db, current_user.id, journal_id): groups[t.emotion or "Untagged"].append(t)
    return sorted([{"emotion": k, "total_pnl": round(sum(t.pnl for t in v), 2), "total_trades": len(v), "win_rate": round(sum(1 for t in v if t.outcome=="win")/len(v)*100,1)} for k,v in groups.items()], key=lambda x: x["total_pnl"], reverse=True)

@router.get("/dayofweek")
def get_stats_by_day_of_week(journal_id: Optional[int] = Query(None), db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    groups = defaultdict(list)
    for t in _trades(db, current_user.id, journal_id): groups[DAYS[t.date.weekday()]].append(t)
    return [{"day": d, "total_pnl": round(sum(t.pnl for t in groups.get(d,[])),2), "total_trades": len(groups.get(d,[])), "win_rate": round(sum(1 for t in groups.get(d,[]) if t.outcome=="win")/len(groups[d])*100,1) if groups.get(d) else 0} for d in DAYS]

@router.get("/equity-curve")
def get_equity_curve(journal_id: Optional[int] = Query(None), db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    trades = _trades(db, current_user.id, journal_id)
    if not trades: return []
    cumulative = 0
    return [{"date": t.date.isoformat(), "pnl": round(t.pnl,2), "cumulative_pnl": round((cumulative := cumulative + t.pnl),2), "instrument": t.instrument} for t in trades]
