from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from database import get_db
from models import Strategy, StrategyCreate, StrategyResponse, User
from routes.auth import get_current_user

router = APIRouter(prefix="/strategies", tags=["strategies"])

@router.get("", response_model=List[StrategyResponse])
def list_strategies(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return db.query(Strategy).filter(Strategy.user_id == current_user.id).order_by(Strategy.created_at.asc()).all()

@router.post("", response_model=StrategyResponse, status_code=201)
def create_strategy(data: StrategyCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    s = Strategy(user_id=current_user.id, **data.model_dump())
    db.add(s); db.commit(); db.refresh(s)
    return s

@router.put("/{strategy_id}", response_model=StrategyResponse)
def update_strategy(strategy_id: int, data: StrategyCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    s = db.query(Strategy).filter(Strategy.id == strategy_id, Strategy.user_id == current_user.id).first()
    if not s: raise HTTPException(404, "Strategy not found")
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(s, k, v)
    db.commit(); db.refresh(s)
    return s

@router.delete("/{strategy_id}", status_code=204)
def delete_strategy(strategy_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    s = db.query(Strategy).filter(Strategy.id == strategy_id, Strategy.user_id == current_user.id).first()
    if not s: raise HTTPException(404, "Strategy not found")
    db.delete(s); db.commit()
