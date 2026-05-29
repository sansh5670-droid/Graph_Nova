from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional
from sqlalchemy.orm import Session
from database import get_db
from models import User
from routes.auth import get_current_user, hash_password, verify_password

router = APIRouter(prefix="/settings", tags=["settings"])


# ── Schemas ────────────────────────────────────────────────────────
class SettingsUpdate(BaseModel):
    initial_capital: Optional[float] = None

class SettingsResponse(BaseModel):
    initial_capital: float

class ProfileUpdate(BaseModel):
    username: str

class PasswordUpdate(BaseModel):
    current_password: str
    new_password: str


# ── Capital ────────────────────────────────────────────────────────
@router.get("", response_model=SettingsResponse)
def get_settings(current_user: User = Depends(get_current_user)):
    return {"initial_capital": current_user.initial_capital or 0.0}

@router.put("", response_model=SettingsResponse)
def update_settings(
    payload: SettingsUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if payload.initial_capital is not None:
        current_user.initial_capital = payload.initial_capital
        db.commit()
        db.refresh(current_user)
    return {"initial_capital": current_user.initial_capital or 0.0}


# ── Profile (username) ─────────────────────────────────────────────
@router.put("/profile")
def update_profile(
    payload: ProfileUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    username = payload.username.strip()
    if not username or len(username) < 3:
        raise HTTPException(status_code=400, detail="Username must be at least 3 characters.")
    if len(username) > 30:
        raise HTTPException(status_code=400, detail="Username must be 30 characters or fewer.")
    conflict = db.query(User).filter(User.username == username, User.id != current_user.id).first()
    if conflict:
        raise HTTPException(status_code=409, detail="That username is already taken.")
    current_user.username = username
    db.commit()
    db.refresh(current_user)
    return {"username": current_user.username, "email": current_user.email}


# ── Password ───────────────────────────────────────────────────────
@router.put("/password")
def change_password(
    payload: PasswordUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Google-auth users have an empty hashed_password
    if not current_user.hashed_password:
        raise HTTPException(status_code=400, detail="Password login is not available for Google accounts.")
    if not verify_password(payload.current_password, current_user.hashed_password):
        raise HTTPException(status_code=400, detail="Current password is incorrect.")
    if len(payload.new_password) < 8:
        raise HTTPException(status_code=400, detail="New password must be at least 8 characters.")
    current_user.hashed_password = hash_password(payload.new_password)
    db.commit()
    return {"message": "Password updated successfully."}


# ── Delete account ─────────────────────────────────────────────────
@router.delete("/account")
def delete_account(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    db.delete(current_user)
    db.commit()
    return {"message": "Account deleted."}
