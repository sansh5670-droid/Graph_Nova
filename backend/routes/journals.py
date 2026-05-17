from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from database import get_db
from models import Journal, JournalCreate, JournalResponse, User
from routes.auth import get_current_user

router = APIRouter(prefix="/journals", tags=["journals"])

@router.get("", response_model=List[JournalResponse])
def list_journals(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return db.query(Journal).filter(Journal.user_id == current_user.id).order_by(Journal.created_at.asc()).all()

@router.post("", response_model=JournalResponse, status_code=201)
def create_journal(data: JournalCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    existing_count = db.query(Journal).filter(Journal.user_id == current_user.id).count()
    j = Journal(user_id=current_user.id, **{k: v for k, v in data.model_dump().items() if k != 'is_default'})
    if data.is_default or existing_count == 0:
        j.is_default = True
    db.add(j); db.commit(); db.refresh(j)
    return j

@router.put("/{journal_id}", response_model=JournalResponse)
def update_journal(journal_id: int, data: JournalCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    j = db.query(Journal).filter(Journal.id == journal_id, Journal.user_id == current_user.id).first()
    if not j: raise HTTPException(404, "Journal not found")
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(j, k, v)
    db.commit(); db.refresh(j)
    return j

@router.delete("/{journal_id}", status_code=204)
def delete_journal(journal_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    j = db.query(Journal).filter(Journal.id == journal_id, Journal.user_id == current_user.id).first()
    if not j: raise HTTPException(404, "Journal not found")
    db.delete(j); db.commit()
