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
    from datetime import date as date_type
    trades = _trades(db, current_user.id, journal_id)
    if not trades:
        return {"total_trades": 0, "total_pnl": 0, "win_rate": 0, "avg_pnl": 0,
                "best_trade": 0, "worst_trade": 0, "current_streak": 0, "streak_type": None,
                "total_wins": 0, "total_losses": 0, "profit_factor": 0, "expectancy": 0,
                "today_pnl": 0, "today_trades": 0}
    total_pnl = sum(t.pnl for t in trades)
    wins   = [t for t in trades if t.outcome == "win"]
    losses = [t for t in trades if t.outcome == "loss"]

    # Streak
    streak, streak_type = 0, None
    for t in reversed(trades):
        if t.outcome == "breakeven": continue
        if streak_type is None: streak_type = t.outcome
        if t.outcome == streak_type: streak += 1
        else: break

    # Profit factor
    gross_wins   = sum(t.pnl for t in wins)
    gross_losses = abs(sum(t.pnl for t in losses))
    profit_factor = round(gross_wins / gross_losses, 2) if gross_losses else None

    # Expectancy ratio = avg_pnl / avg_loss
    # Answers: "for every ₹1 lost on average, how much do you net per trade?"
    # Mathematically distinct from avg_pnl (it's avg_pnl ÷ avg_loss, dimensionless)
    win_rate  = len(wins)  / len(trades)
    loss_rate = len(losses) / len(trades)
    avg_win   = gross_wins  / len(wins)   if wins   else 0
    avg_loss  = gross_losses / len(losses) if losses else 0
    raw_expectancy = win_rate * avg_win - loss_rate * avg_loss   # == avg_pnl, kept for reference
    expectancy = round(raw_expectancy / avg_loss, 2) if avg_loss else None  # dimensionless ratio

    # Today
    today = date_type.today()
    today_trades_list = [t for t in trades if t.date == today]
    today_pnl    = round(sum(t.pnl for t in today_trades_list), 2)
    today_trades = len(today_trades_list)

    return {
        "total_trades": len(trades), "total_pnl": round(total_pnl, 2),
        "win_rate": round(win_rate * 100, 1), "avg_pnl": round(total_pnl / len(trades), 2),
        "best_trade": max(t.pnl for t in trades), "worst_trade": min(t.pnl for t in trades),
        "current_streak": streak, "streak_type": streak_type,
        "total_wins": len(wins), "total_losses": len(losses),
        "profit_factor": profit_factor, "expectancy": expectancy,
        "today_pnl": today_pnl, "today_trades": today_trades,
    }

@router.get("/instrument")
def get_stats_by_instrument(journal_id: Optional[int] = Query(None), db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    groups = defaultdict(list)
    for t in _trades(db, current_user.id, journal_id): groups[t.instrument].append(t)
    return sorted([{"instrument": k, "total_pnl": round(sum(t.pnl for t in v), 2), "total_trades": len(v), "win_rate": round(sum(1 for t in v if t.outcome=="win")/len(v)*100,1)} for k,v in groups.items()], key=lambda x: x["total_pnl"], reverse=True)

@router.get("/strategy")
def get_stats_by_strategy(journal_id: Optional[int] = Query(None), db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    groups = defaultdict(list)
    for t in _trades(db, current_user.id, journal_id): groups[t.strategy or "Untagged"].append(t)
    result = []
    for k, v in groups.items():
        wins   = [t for t in v if t.outcome == "win"]
        losses = [t for t in v if t.outcome == "loss"]
        gw = sum(t.pnl for t in wins)
        gl = abs(sum(t.pnl for t in losses))
        result.append({
            "strategy":      k,
            "total_pnl":     round(sum(t.pnl for t in v), 2),
            "total_trades":  len(v),
            "wins":          len(wins),
            "losses":        len(losses),
            "win_rate":      round(len(wins) / len(v) * 100, 1),
            "avg_win":       round(gw / len(wins),   2) if wins   else 0,
            "avg_loss":      round(gl / len(losses), 2) if losses else 0,
            "profit_factor": round(gw / gl, 2)          if gl     else None,
        })
    return sorted(result, key=lambda x: x["total_pnl"], reverse=True)

@router.get("/monthly")
def get_stats_by_month(journal_id: Optional[int] = Query(None), db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    groups = defaultdict(list)
    for t in _trades(db, current_user.id, journal_id):
        groups[t.date.strftime("%Y-%m")].append(t)
    result = []
    for k in sorted(groups):
        v = groups[k]
        result.append({
            "month":        k,
            "total_pnl":    round(sum(t.pnl for t in v), 2),
            "total_trades": len(v),
            "win_rate":     round(sum(1 for t in v if t.outcome == "win") / len(v) * 100, 1),
        })
    return result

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
    daily: dict = defaultdict(float)
    for t in trades:
        net = t.pnl - (t.fees or 0.0)
        daily[t.date.isoformat()] += net
    initial = current_user.initial_capital or 0.0
    cumulative = initial
    result = []
    for d in sorted(daily):
        cumulative += daily[d]
        result.append({"date": d, "pnl": round(daily[d], 2), "cumulative_pnl": round(cumulative, 2)})
    return result
