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
        raise HTTPException(503, detail="Payment gateway not configured.")
    return razorpay.Client(auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET))


def _referrer(code: str, db: Session):
    """Return the User who owns this referral code, or None."""
    if not code:
        return None
    return db.query(User).filter(User.referral_code == code.strip().upper()).first()


# ── schemas ─────────────────────────────────────────────────────
class CreateOrderRequest(BaseModel):
    referral_code: str = ""


class VerifyRequest(BaseModel):
    razorpay_order_id:   str
    razorpay_payment_id: str
    razorpay_signature:  str
    referral_code:       str = ""   # pass this back so we can credit the referrer


class TestActivateRequest(BaseModel):
    secret:        str
    referral_code: str = ""


# ── routes ─────────────────────────────────────────────────────
@router.post("/create-order")
def create_order(
    body: CreateOrderRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Step 1 — create a Razorpay order; frontend opens the checkout popup."""
    # Already pro — no need to pay again
    if current_user.plan == "pro":
        raise HTTPException(400, detail="Account is already Pro.")

    client = _razorpay_client()
    referrer = _referrer(body.referral_code, db)
    amount   = PRICE_DISCOUNTED if referrer else PRICE_FULL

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
        "key_id":   RAZORPAY_KEY_ID,
    }


@router.post("/verify")
def verify_payment(
    body: VerifyRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Step 2 — verify Razorpay HMAC signature, then upgrade to Pro.
    Also links referred_by_id so the referrer gets credit.
    """
    if not RAZORPAY_KEY_SECRET:
        raise HTTPException(503, detail="Payment gateway not configured.")

    # Verify signature — this is the cryptographic proof of a real payment
    expected = hmac.new(
        RAZORPAY_KEY_SECRET.encode("utf-8"),
        f"{body.razorpay_order_id}|{body.razorpay_payment_id}".encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()

    if not hmac.compare_digest(expected, body.razorpay_signature):
        raise HTTPException(400, detail="Payment verification failed — invalid signature.")

    # Upgrade to Pro
    current_user.plan = "pro"

    # Credit the referrer (only if not already linked)
    if body.referral_code and current_user.referred_by_id is None:
        referrer = _referrer(body.referral_code, db)
        if referrer and referrer.id != current_user.id:
            current_user.referred_by_id = referrer.id

    db.commit()
    db.refresh(current_user)
    return {"plan": current_user.plan}


@router.get("/status")
def get_plan_status(current_user: User = Depends(get_current_user)):
    return {"plan": current_user.plan}


@router.post("/test-activate")
def test_activate(
    body: TestActivateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    TEST ONLY — activates Pro + links referral.
    Requires TEST_SECRET env var to match. Remove before public launch.
    """
    test_secret = os.getenv("TEST_SECRET", "")
    if not test_secret or body.secret != test_secret:
        raise HTTPException(403, detail="Forbidden")

    current_user.plan = "pro"
    if body.referral_code and current_user.referred_by_id is None:
        referrer = _referrer(body.referral_code, db)
        if referrer and referrer.id != current_user.id:
            current_user.referred_by_id = referrer.id

    db.commit()
    db.refresh(current_user)
    return {"plan": current_user.plan, "referred_by_id": current_user.referred_by_id}
