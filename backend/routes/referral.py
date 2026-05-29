import re
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from database import get_db
from models import User, Trade
from routes.auth import get_current_user

router = APIRouter(prefix="/referral", tags=["referral"])

CODE_RE = re.compile(r'^[A-Z0-9_]{3,20}$')

class SetCodeRequest(BaseModel):
    code: str

@router.get("/validate/{code}")
def validate_code(code: str, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.referral_code == code.upper()).first()
    return {"valid": user is not None}

@router.get("/check/{code}")
def check_code_available(
    code: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Check if a code word is available (not taken by someone else)."""
    upper = code.upper()
    if not CODE_RE.match(upper):
        return {"available": False, "reason": "invalid_format"}
    existing = db.query(User).filter(User.referral_code == upper).first()
    if existing and existing.id != current_user.id:
        return {"available": False, "reason": "taken"}
    return {"available": True}

@router.put("/code")
def set_referral_code(
    body: SetCodeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Let the user set a custom referral code word."""
    upper = body.code.strip().upper()
    if not CODE_RE.match(upper):
        raise HTTPException(status_code=400, detail="Code must be 3–20 characters: letters, numbers, or underscores only.")
    existing = db.query(User).filter(User.referral_code == upper).first()
    if existing and existing.id != current_user.id:
        raise HTTPException(status_code=409, detail="That code is already taken.")
    current_user.referral_code = upper
    db.commit()
    db.refresh(current_user)
    return {"code": current_user.referral_code}

@router.get("")
def get_referral_info(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    referrals = db.query(User).filter(User.referred_by_id == current_user.id).all()

    active_ids = {
        r[0] for r in db.query(Trade.user_id)
        .filter(Trade.user_id.in_([r.id for r in referrals]))
        .distinct().all()
    } if referrals else set()

    return {
        "code": current_user.referral_code,  # None if not set yet
        "total_referred": len(referrals),
        "active_count":   len(active_ids),
        "referrals": [
            {
                "username":  r.username,
                "joined_at": r.created_at.strftime("%b %Y"),
                "is_active": r.id in active_ids,
            }
            for r in sorted(referrals, key=lambda x: x.created_at, reverse=True)
        ],
    }
