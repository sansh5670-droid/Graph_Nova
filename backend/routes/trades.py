from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import date
from database import get_db
from models import Trade, TradeCreate, TradeResponse, User
from routes.auth import get_current_user

router = APIRouter(prefix="/trades", tags=["trades"])

def calculate_pnl(direction: str, entry: float, exit_price: float, qty: float) -> float:
    if direction.lower() == "long":
        return (exit_price - entry) * qty
    return (entry - exit_price) * qty

def get_outcome(pnl: float) -> str:
    if pnl > 0: return "win"
    elif pnl < 0: return "loss"
    return "breakeven"

@router.post("", response_model=TradeResponse, status_code=status.HTTP_201_CREATED)
def create_trade(data: TradeCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    gross_pnl = calculate_pnl(data.direction, data.entry_price, data.exit_price, data.quantity)
    fees = round(data.fees or 0.0, 2)
    net_pnl = round(gross_pnl - fees, 2)
    trade = Trade(
        user_id=current_user.id, journal_id=data.journal_id,
        date=data.date, instrument=data.instrument.upper(),
        trade_type=data.trade_type.lower(), direction=data.direction.lower(),
        entry_price=data.entry_price, exit_price=data.exit_price,
        stop_loss=data.stop_loss, quantity=data.quantity,
        pnl=net_pnl, fees=fees, strategy=data.strategy, outcome=get_outcome(net_pnl),
        emotion=data.emotion, rule_violation=data.rule_violation, notes=data.notes,
    )
    db.add(trade); db.commit(); db.refresh(trade)
    return trade

@router.get("", response_model=List[TradeResponse])
def list_trades(
    skip: int = 0, limit: int = 100,
    journal_id: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    q = db.query(Trade).filter(Trade.user_id == current_user.id)
    if journal_id is not None:
        q = q.filter(Trade.journal_id == journal_id)
    return q.order_by(Trade.date.desc(), Trade.created_at.desc()).offset(skip).limit(limit).all()

@router.get("/{trade_id}", response_model=TradeResponse)
def get_trade(trade_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    trade = db.query(Trade).filter(Trade.id == trade_id, Trade.user_id == current_user.id).first()
    if not trade: raise HTTPException(status_code=404, detail="Trade not found")
    return trade

@router.delete("/{trade_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_trade(trade_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    trade = db.query(Trade).filter(Trade.id == trade_id, Trade.user_id == current_user.id).first()
    if not trade: raise HTTPException(status_code=404, detail="Trade not found")
    db.delete(trade); db.commit()
