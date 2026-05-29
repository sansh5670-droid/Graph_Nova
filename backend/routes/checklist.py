from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from pydantic import BaseModel
from database import get_db
from models import ChecklistItem, User
from routes.auth import get_current_user

router = APIRouter(prefix="/checklist", tags=["checklist"])

class ItemCreate(BaseModel):
    text: str
    category: str = "pre"
    position: int = 0

class ItemResponse(BaseModel):
    id: int
    text: str
    category: str
    position: int
    class Config:
        from_attributes = True

@router.get("", response_model=List[ItemResponse])
def list_items(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return (
        db.query(ChecklistItem)
        .filter(ChecklistItem.user_id == current_user.id)
        .order_by(ChecklistItem.category.asc(), ChecklistItem.position.asc(), ChecklistItem.created_at.asc())
        .all()
    )

@router.post("", response_model=ItemResponse, status_code=201)
def create_item(data: ItemCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    item = ChecklistItem(user_id=current_user.id, **data.model_dump())
    db.add(item); db.commit(); db.refresh(item)
    return item

@router.delete("/{item_id}", status_code=204)
def delete_item(item_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    item = db.query(ChecklistItem).filter(ChecklistItem.id == item_id, ChecklistItem.user_id == current_user.id).first()
    if not item:
        raise HTTPException(404, "Not found")
    db.delete(item); db.commit()
