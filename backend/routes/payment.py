import os
import hmac
import hashlib
import json
import razorpay
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel
from sqlalchemy.orm import Session
from database import get_db
from models import User
from routes.auth import get_current_user

router = APIRouter(prefix="/payment", tags=["payment"])

RAZORPAY_KEY_ID             = os.getenv("RAZORPAY_KEY_ID", "")
RAZORPAY_KEY_SECRET         = os.getenv("RAZORPAY_KEY_SECRET", "")
RAZORPAY_WEBHOOK_SECRET     = os.getenv("RAZORPAY_WEBHOOK_SECRET", "")

# Create these plans once in the Razorpay dashboard (or via /payment/setup-plans),
# then paste the plan IDs into your .env file.
RAZORPAY_PLAN_ID_FULL       = os.getenv("RAZORPAY_PLAN_ID_FULL", "")       # ₹399/month
RAZORPAY_PLAN_ID_DISCOUNTED = os.getenv("RAZORPAY_PLAN_ID_DISCOUNTED", "") # ₹299/month


# ── helpers ────────────────────────────────────────────────────
def _razorpay_client():
    if not RAZORPAY_KEY_ID or not RAZORPAY_KEY_SECRET:
        raise HTTPException(503, detail="Payment gateway not configured.")
    return razorpay.Client(auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET))


def _referrer(code: str, db: Session):
    if not code:
        return None
    return db.query(User).filter(User.referral_code == code.strip().upper()).first()


def _verify_subscription_signature(payment_id: str, subscription_id: str, signature: str) -> bool:
    expected = hmac.new(
        RAZORPAY_KEY_SECRET.encode("utf-8"),
        f"{payment_id}|{subscription_id}".encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()
    return hmac.compare_digest(expected, signature)


# ── schemas ─────────────────────────────────────────────────────
class CreateSubscriptionRequest(BaseModel):
    referral_code: str = ""


class VerifySubscriptionRequest(BaseModel):
    razorpay_payment_id:      str
    razorpay_subscription_id: str
    razorpay_signature:       str
    referral_code:            str = ""


class TestActivateRequest(BaseModel):
    secret:        str
    referral_code: str = ""


# ── one-time plan setup (run once, then set env vars) ──────────
@router.post("/setup-plans")
def setup_plans(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """
    Creates the two monthly plans in Razorpay if they don't exist yet.
    Call this once after deployment, note the returned plan IDs, and set
    RAZORPAY_PLAN_ID_FULL and RAZORPAY_PLAN_ID_DISCOUNTED in your .env.
    """
    client = _razorpay_client()

    full_plan = client.plan.create({
        "period": "monthly",
        "interval": 1,
        "item": {
            "name":     "GraphNova Pro",
            "amount":   39900,
            "currency": "INR",
            "description": "GraphNova Pro — Monthly subscription",
        },
    })

    discounted_plan = client.plan.create({
        "period": "monthly",
        "interval": 1,
        "item": {
            "name":     "GraphNova Pro (Referral)",
            "amount":   29900,
            "currency": "INR",
            "description": "GraphNova Pro — Monthly subscription (referral discount)",
        },
    })

    return {
        "full_plan_id":       full_plan["id"],
        "discounted_plan_id": discounted_plan["id"],
        "note": "Set these as RAZORPAY_PLAN_ID_FULL and RAZORPAY_PLAN_ID_DISCOUNTED in your .env",
    }


# ── create subscription ─────────────────────────────────────────
@router.post("/create-subscription")
def create_subscription(
    body: CreateSubscriptionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Step 1 — create a Razorpay subscription; frontend opens the checkout popup.
    The subscription auto-renews every month until cancelled.
    """
    if current_user.subscription_status == "active":
        raise HTTPException(400, detail="An active subscription already exists.")

    if not RAZORPAY_PLAN_ID_FULL:
        raise HTTPException(503, detail="Subscription plans not configured. Run POST /payment/setup-plans first.")

    client   = _razorpay_client()
    referrer = _referrer(body.referral_code, db)
    plan_id  = RAZORPAY_PLAN_ID_DISCOUNTED if (referrer and RAZORPAY_PLAN_ID_DISCOUNTED) else RAZORPAY_PLAN_ID_FULL

    subscription = client.subscription.create({
        "plan_id":          plan_id,
        "total_count":      120,  # max 10 years; user can cancel anytime
        "quantity":         1,
        "customer_notify":  1,    # Razorpay emails the customer on renewal
        "notes": {
            "user_id":       str(current_user.id),
            "referral_code": body.referral_code,
        },
    })

    # Persist subscription ID so the webhook can look up this user
    current_user.razorpay_subscription_id = subscription["id"]
    current_user.subscription_status      = "created"
    db.commit()

    return {
        "subscription_id": subscription["id"],
        "key_id":          RAZORPAY_KEY_ID,
    }


# ── verify first payment ────────────────────────────────────────
@router.post("/verify-subscription")
def verify_subscription(
    body: VerifySubscriptionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Step 2 — verify the HMAC signature after the first payment, then activate Pro.
    Subsequent renewals are handled automatically by the webhook.
    """
    if not RAZORPAY_KEY_SECRET:
        raise HTTPException(503, detail="Payment gateway not configured.")

    if not _verify_subscription_signature(
        body.razorpay_payment_id,
        body.razorpay_subscription_id,
        body.razorpay_signature,
    ):
        raise HTTPException(400, detail="Payment verification failed — invalid signature.")

    current_user.plan                     = "pro"
    current_user.subscription_status      = "active"
    current_user.razorpay_subscription_id = body.razorpay_subscription_id

    if body.referral_code and current_user.referred_by_id is None:
        referrer = _referrer(body.referral_code, db)
        if referrer and referrer.id != current_user.id:
            current_user.referred_by_id = referrer.id

    db.commit()
    db.refresh(current_user)
    return {"plan": current_user.plan, "subscription_status": current_user.subscription_status}


# ── webhook (no auth — called by Razorpay) ─────────────────────
@router.post("/webhook")
async def razorpay_webhook(request: Request, db: Session = Depends(get_db)):
    """
    Razorpay calls this endpoint automatically on every subscription event.
    Set the webhook URL in your Razorpay dashboard and configure RAZORPAY_WEBHOOK_SECRET.
    """
    body_bytes = await request.body()

    # Verify webhook authenticity
    if RAZORPAY_WEBHOOK_SECRET:
        received_sig = request.headers.get("x-razorpay-signature", "")
        expected_sig = hmac.new(
            RAZORPAY_WEBHOOK_SECRET.encode("utf-8"),
            body_bytes,
            hashlib.sha256,
        ).hexdigest()
        if not hmac.compare_digest(expected_sig, received_sig):
            raise HTTPException(400, detail="Invalid webhook signature.")

    event = json.loads(body_bytes)
    event_type = event.get("event")

    sub_entity = event.get("payload", {}).get("subscription", {}).get("entity", {})
    sub_id     = sub_entity.get("id")
    if not sub_id:
        return {"status": "ignored"}

    user = db.query(User).filter(User.razorpay_subscription_id == sub_id).first()
    if not user:
        return {"status": "user_not_found"}

    if event_type == "subscription.charged":
        # Successful renewal — keep/restore Pro access
        current_end = sub_entity.get("current_end")
        user.plan                = "pro"
        user.subscription_status = "active"
        if current_end:
            user.plan_expires_at = datetime.fromtimestamp(current_end, tz=timezone.utc)

    elif event_type == "subscription.halted":
        # Payment failed after retries — Razorpay halts the subscription
        user.subscription_status = "halted"
        user.plan                = "free"

    elif event_type in ("subscription.cancelled", "subscription.completed", "subscription.expired"):
        user.subscription_status = event_type.split(".")[1]  # cancelled / completed / expired
        user.plan                = "free"

    elif event_type == "subscription.authenticated":
        # Mandate registered (for UPI AutoPay / e-NACH) — first charge hasn't happened yet
        user.subscription_status = "authenticated"

    db.commit()
    return {"status": "ok"}


# ── cancel subscription ─────────────────────────────────────────
@router.post("/cancel-subscription")
def cancel_subscription(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Cancels the subscription at the end of the current billing period.
    The user keeps Pro access until their next renewal date.
    """
    if not current_user.razorpay_subscription_id:
        raise HTTPException(400, detail="No active subscription found.")
    if current_user.subscription_status not in ("active", "authenticated", "created"):
        raise HTTPException(400, detail="Subscription is not in a cancellable state.")

    client = _razorpay_client()
    # cancel_at_cycle_end=1 means cancel after current period, not immediately
    client.subscription.cancel(
        current_user.razorpay_subscription_id,
        {"cancel_at_cycle_end": 1},
    )

    current_user.subscription_status = "cancelled"
    db.commit()
    return {"status": "cancelled", "note": "Access continues until the current billing period ends."}


# ── status ──────────────────────────────────────────────────────
@router.get("/status")
def get_plan_status(current_user: User = Depends(get_current_user)):
    return {
        "plan":                current_user.plan,
        "subscription_status": current_user.subscription_status,
        "plan_expires_at":     current_user.plan_expires_at,
    }


# ── test helpers (remove before public launch) ─────────────────
@router.post("/test-activate")
def test_activate(
    body: TestActivateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    test_secret = os.getenv("TEST_SECRET", "")
    if not test_secret or body.secret != test_secret:
        raise HTTPException(403, detail="Forbidden")

    current_user.plan                = "pro"
    current_user.subscription_status = "active"
    if body.referral_code and current_user.referred_by_id is None:
        referrer = _referrer(body.referral_code, db)
        if referrer and referrer.id != current_user.id:
            current_user.referred_by_id = referrer.id

    db.commit()
    db.refresh(current_user)
    return {"plan": current_user.plan, "referred_by_id": current_user.referred_by_id}
