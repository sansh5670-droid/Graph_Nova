import os
import hmac
import hashlib
import razorpay
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from database import get_db
from models import User
from routes.auth import get_current_user

router = APIRouter(prefix="/payment", tags=["payment"])

RAZORPAY_KEY_ID     = os.getenv("RAZORPAY_KEY_ID", "")
RAZORPAY_KEY_SECRET = os.getenv("RAZORPAY_KEY_SECRET", "")

# Prices in paise (1 INR = 100 paise)
PRICE_FULL       = 39900   # ₹399
PRICE_DISCOUNTED = 29900   # ₹299 (with valid referral code)


# ── helpers ────────────────────────────────────────────────────
def _razorpay_client():
    if not RAZORPAY_KEY_ID or not RAZORPAY_KEY_SECRET:
        raise HTTPException(503, detail="Payment gateway not configured. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to your .env file.")
    return razorpay.Client(auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET))


def _is_valid_referral(code: str, db: Session) -> bool:
    if not code:
        return False
    return db.query(User).filter(User.referral_code == code.upper()).first() is not None


# ── request / response schemas ─────────────────────────────────
class CreateOrderRequest(BaseModel):
    referral_code: str = ""


class VerifyRequest(BaseModel):
    razorpay_order_id:   str
    razorpay_payment_id: str
    razorpay_signature:  str


# ── routes ─────────────────────────────────────────────────────
@router.post("/create-order")
def create_order(
    body: CreateOrderRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Step 1: Frontend calls this to get a Razorpay order_id before opening the checkout popup.
    """
    client = _razorpay_client()
    amount = PRICE_DISCOUNTED if _is_valid_referral(body.referral_code, db) else PRICE_FULL

    order = client.order.create({
        "amount":   amount,
        "currency": "INR",
        "notes": {
            "user_id":       str(current_user.id),
            "referral_code": body.referral_code,
        },
    })

    return {
        "order_id": order["id"],
        "amount":   order["amount"],
        "currency": order["currency"],
        "key_id":   RAZORPAY_KEY_ID,   # safe to send to frontend; never send the secret
    }


@router.post("/verify")
def verify_payment(
    body: VerifyRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Step 2: After Razorpay calls the frontend handler, frontend sends the three IDs here.
    We verify the HMAC signature before upgrading the user.
    """
    if not RAZORPAY_KEY_SECRET:
        raise HTTPException(503, detail="Payment gateway not configured.")

    # Razorpay signature = HMAC-SHA256(order_id + "|" + payment_id, key_secret)
    expected = hmac.new(
        RAZORPAY_KEY_SECRET.encode("utf-8"),
        f"{body.razorpay_order_id}|{body.razorpay_payment_id}".encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()

    if not hmac.compare_digest(expected, body.razorpay_signature):
        raise HTTPException(400, detail="Payment verification failed — signature mismatch.")

    current_user.plan = "pro"
    db.commit()
    db.refresh(current_user)
    return {"plan": current_user.plan}


@router.post("/activate")
def activate_plan(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    DEV ONLY — activates pro without payment.
    Remove this route (or gate it behind an admin check) before going live.
    """
    current_user.plan = "pro"
    db.commit()
    db.refresh(current_user)
    return {"plan": current_user.plan, "message": "Plan activated (dev mode)"}


@router.get("/status")
def get_plan_status(current_user: User = Depends(get_current_user)):
    return {"plan": current_user.plan}
