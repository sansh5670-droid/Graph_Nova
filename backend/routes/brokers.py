import hmac
import hashlib
import json
import time
from datetime import datetime, date, timedelta
from typing import List

import requests
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from database import get_db
from models import (
    BrokerConnection,
    BrokerConnectRequest,
    BrokerConnectionResponse,
    Trade,
    User,
)
from routes.auth import get_current_user
from routes.trades import calculate_pnl, get_outcome

router = APIRouter(prefix="/brokers", tags=["brokers"])

TIMEOUT = 15  # seconds for all outbound HTTP calls


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _parse_date(value: str) -> date:
    """Try common date formats and return a date object."""
    for fmt in ("%Y-%m-%d", "%d-%m-%Y", "%Y-%m-%dT%H:%M:%S", "%Y-%m-%d %H:%M:%S"):
        try:
            return datetime.strptime(value[:len(fmt)], fmt).date()
        except (ValueError, TypeError):
            continue
    raise ValueError(f"Cannot parse date: {value!r}")


def _duplicate_exists(db: Session, user_id: int, trade_date: date, instrument: str,
                      entry_price: float, quantity: float) -> bool:
    return db.query(Trade).filter(
        Trade.user_id == user_id,
        Trade.date == trade_date,
        Trade.instrument == instrument,
        Trade.entry_price == entry_price,
        Trade.quantity == quantity,
    ).first() is not None


def _save_trades(db: Session, user_id: int, raw_trades: list) -> tuple[int, int]:
    """Insert trades that don't already exist. Returns (synced, skipped)."""
    synced = 0
    skipped = 0
    for t in raw_trades:
        try:
            trade_date = t["date"] if isinstance(t["date"], date) else _parse_date(str(t["date"]))
            instrument = str(t["instrument"]).upper()
            entry_price = float(t["entry_price"])
            exit_price = float(t["exit_price"])
            quantity = float(t["quantity"])
            direction = str(t.get("direction", "long")).lower()
            trade_type = str(t.get("trade_type", "intraday")).lower()

            if _duplicate_exists(db, user_id, trade_date, instrument, entry_price, quantity):
                skipped += 1
                continue

            pnl = t.get("pnl")
            if pnl is None:
                pnl = calculate_pnl(direction, entry_price, exit_price, quantity)
            pnl = round(float(pnl), 2)

            trade = Trade(
                user_id=user_id,
                date=trade_date,
                instrument=instrument,
                trade_type=trade_type,
                direction=direction,
                entry_price=entry_price,
                exit_price=exit_price,
                quantity=quantity,
                pnl=pnl,
                outcome=get_outcome(pnl),
            )
            db.add(trade)
            synced += 1
        except Exception:
            skipped += 1

    if synced:
        db.commit()
    return synced, skipped


# ---------------------------------------------------------------------------
# Broker fetch functions
# ---------------------------------------------------------------------------

def _fetch_dhan(creds: dict) -> tuple[list, list]:
    """Fetch last 90 days of trades from Dhan. Returns (trades, errors)."""
    client_id = creds.get("client_id", "")
    access_token = creds.get("access_token", "")
    if not client_id or not access_token:
        return [], ["Dhan: missing client_id or access_token in credentials"]

    headers = {
        "access-token": access_token,
        "client-id": client_id,
        "Content-Type": "application/json",
    }

    to_date = date.today()
    from_date = to_date - timedelta(days=90)
    url = "https://api.dhan.co/v2/tradeHistory"

    all_fills: list[dict] = []
    errors: list[str] = []
    page = 0

    while True:
        payload = {
            "fromDate": from_date.strftime("%Y-%m-%d"),
            "toDate": to_date.strftime("%Y-%m-%d"),
            "page": page,
        }
        try:
            resp = requests.post(url, json=payload, headers=headers, timeout=TIMEOUT)
            resp.raise_for_status()
        except requests.exceptions.HTTPError as exc:
            errors.append(f"Dhan HTTP error (page {page}): {exc}")
            break
        except requests.exceptions.RequestException as exc:
            errors.append(f"Dhan request error (page {page}): {exc}")
            break

        try:
            body = resp.json()
        except ValueError:
            errors.append(f"Dhan: invalid JSON on page {page}")
            break

        data = body.get("data") or []
        if not data:
            break
        all_fills.extend(data)
        page += 1

    # Group fills by symbol, then zip BUYs with SELLs
    trades: list[dict] = []
    groups: dict[str, dict[str, list]] = {}
    for fill in all_fills:
        symbol = fill.get("tradingSymbol", "UNKNOWN")
        tx = str(fill.get("transactionType", "")).upper()
        groups.setdefault(symbol, {"BUY": [], "SELL": []})
        if tx in ("BUY", "SELL"):
            groups[symbol][tx].append(fill)

    for symbol, sides in groups.items():
        buys = sorted(sides["BUY"], key=lambda x: x.get("createTime", ""))
        sells = sorted(sides["SELL"], key=lambda x: x.get("createTime", ""))
        for buy, sell in zip(buys, sells):
            try:
                trade_date = _parse_date(str(buy.get("createTime", date.today().isoformat())))
                trades.append({
                    "date": trade_date,
                    "instrument": symbol,
                    "direction": "long",
                    "trade_type": "intraday",
                    "entry_price": float(buy.get("tradedPrice", 0)),
                    "exit_price": float(sell.get("tradedPrice", 0)),
                    "quantity": float(buy.get("tradedQuantity", 0)),
                    "pnl": None,
                })
            except Exception as exc:
                errors.append(f"Dhan: error pairing {symbol}: {exc}")

    return trades, errors


def _fetch_upstox(creds: dict) -> tuple[list, list]:
    """Fetch P&L trades from Upstox for the current and previous FY."""
    access_token = creds.get("access_token", "")
    if not access_token:
        return [], ["Upstox: missing access_token in credentials"]

    headers = {"Authorization": f"Bearer {access_token}"}
    url = "https://api.upstox.com/v2/trade/profit-loss/data"

    # Determine current financial year string, e.g. "2526" for FY 2025-26
    today = date.today()
    fy_start_year = today.year if today.month >= 4 else today.year - 1
    current_fy = f"{str(fy_start_year)[2:]}{str(fy_start_year + 1)[2:]}"
    prev_fy = f"{str(fy_start_year - 1)[2:]}{str(fy_start_year)[2:]}"

    all_trades: list[dict] = []
    errors: list[str] = []

    for fy in [current_fy, prev_fy]:
        for segment in ["EQ", "FO"]:
            page = 1
            while True:
                params = {
                    "segment": segment,
                    "financial_year": fy,
                    "page_number": page,
                    "page_size": 50,
                }
                try:
                    resp = requests.get(url, headers=headers, params=params, timeout=TIMEOUT)
                    resp.raise_for_status()
                except requests.exceptions.HTTPError as exc:
                    errors.append(f"Upstox HTTP error ({segment} FY{fy} page {page}): {exc}")
                    break
                except requests.exceptions.RequestException as exc:
                    errors.append(f"Upstox request error ({segment} FY{fy}): {exc}")
                    break

                try:
                    body = resp.json()
                except ValueError:
                    errors.append(f"Upstox: invalid JSON ({segment} FY{fy} page {page})")
                    break

                trades_raw = (body.get("data") or {}).get("trades") or []
                if not trades_raw:
                    break

                for item in trades_raw:
                    try:
                        all_trades.append({
                            "date": _parse_date(str(item.get("tradeDate", date.today().isoformat()))),
                            "instrument": item.get("tradingSymbol", "UNKNOWN"),
                            "direction": "long",
                            "trade_type": "intraday" if segment == "EQ" else "futures",
                            "entry_price": float(item.get("buyPrice", 0)),
                            "exit_price": float(item.get("sellPrice", 0)),
                            "quantity": float(item.get("buyQuantity", item.get("sellQuantity", 0))),
                            "pnl": float(item.get("profit", 0)),
                        })
                    except Exception as exc:
                        errors.append(f"Upstox: error mapping trade: {exc}")

                page += 1

    return all_trades, errors


def _fetch_angelone(creds: dict) -> tuple[list, list]:
    """Fetch trade book from Angel One SmartAPI."""
    api_key = creds.get("api_key", "")
    jwt_token = creds.get("jwt_token", "")
    if not api_key or not jwt_token:
        return [], ["Angel One: missing api_key or jwt_token in credentials"]

    url = "https://apiconnect.angelbroking.com/rest/secure/angelbroking/order/v1/getTradeBook"
    headers = {
        "Authorization": f"Bearer {jwt_token}",
        "X-PrivateKey": api_key,
        "Accept": "application/json",
        "Content-Type": "application/json",
    }

    try:
        resp = requests.get(url, headers=headers, timeout=TIMEOUT)
        resp.raise_for_status()
    except requests.exceptions.HTTPError as exc:
        return [], [f"Angel One HTTP error: {exc}"]
    except requests.exceptions.RequestException as exc:
        return [], [f"Angel One request error: {exc}"]

    try:
        body = resp.json()
    except ValueError:
        return [], ["Angel One: invalid JSON response"]

    fills = body.get("data") or []
    if not fills:
        return [], []

    # Group by symbol, pair BUY with SELL
    groups: dict[str, dict[str, list]] = {}
    for fill in fills:
        symbol = fill.get("tradingsymbol", "UNKNOWN")
        tx = str(fill.get("transactiontype", "")).upper()
        groups.setdefault(symbol, {"BUY": [], "SELL": []})
        if tx in ("BUY", "SELL"):
            groups[symbol][tx].append(fill)

    trades: list[dict] = []
    errors: list[str] = []

    for symbol, sides in groups.items():
        buys = sorted(sides["BUY"], key=lambda x: x.get("filltime", ""))
        sells = sorted(sides["SELL"], key=lambda x: x.get("filltime", ""))

        for buy, sell in zip(buys, sells):
            try:
                fill_time = buy.get("filltime") or sell.get("filltime", "")
                trade_date = _parse_date(str(fill_time)) if fill_time else date.today()
                trades.append({
                    "date": trade_date,
                    "instrument": symbol,
                    "direction": "long",
                    "trade_type": "intraday",
                    "entry_price": float(buy.get("tradeprice", 0)),
                    "exit_price": float(sell.get("tradeprice", 0)),
                    "quantity": float(buy.get("quantity", 0)),
                    "pnl": None,
                })
            except Exception as exc:
                errors.append(f"Angel One: error pairing {symbol}: {exc}")

        # Handle SELL-first (short trades)
        if len(sells) > len(buys):
            for sell in sells[len(buys):]:
                # unpaired sell — look for leftover buys (none here, short position)
                try:
                    fill_time = sell.get("filltime", "")
                    trade_date = _parse_date(str(fill_time)) if fill_time else date.today()
                    trades.append({
                        "date": trade_date,
                        "instrument": symbol,
                        "direction": "short",
                        "trade_type": "intraday",
                        "entry_price": float(sell.get("tradeprice", 0)),
                        "exit_price": 0.0,
                        "quantity": float(sell.get("quantity", 0)),
                        "pnl": None,
                    })
                except Exception as exc:
                    errors.append(f"Angel One: error mapping short {symbol}: {exc}")

    return trades, errors


def _fetch_delta(creds: dict) -> tuple[list, list]:
    """Fetch fills from Delta Exchange with HMAC-SHA256 auth."""
    api_key = creds.get("api_key", "")
    api_secret = creds.get("api_secret", "")
    if not api_key or not api_secret:
        return [], ["Delta Exchange: missing api_key or api_secret in credentials"]

    url = "https://api.delta.exchange/v2/fills"
    all_fills: list[dict] = []
    errors: list[str] = []
    page_num = 1

    while True:
        ts = str(int(time.time()))
        method = "GET"
        path = "/v2/fills"
        body_str = ""
        sig_data = method + ts + path + body_str
        signature = hmac.new(
            api_secret.encode(), sig_data.encode(), hashlib.sha256
        ).hexdigest()

        headers = {
            "api-key": api_key,
            "timestamp": ts,
            "signature": signature,
            "Content-Type": "application/json",
        }
        params = {"page_size": 100, "page_num": page_num}

        try:
            resp = requests.get(url, headers=headers, params=params, timeout=TIMEOUT)
            resp.raise_for_status()
        except requests.exceptions.HTTPError as exc:
            errors.append(f"Delta Exchange HTTP error (page {page_num}): {exc}")
            break
        except requests.exceptions.RequestException as exc:
            errors.append(f"Delta Exchange request error: {exc}")
            break

        try:
            body = resp.json()
        except ValueError:
            errors.append(f"Delta Exchange: invalid JSON on page {page_num}")
            break

        fills = body.get("result") or []
        if not fills:
            break
        all_fills.extend(fills)
        page_num += 1

    # Group fills by symbol + date, pair buy/sell
    groups: dict[str, dict[str, list]] = {}
    for fill in all_fills:
        symbol = (fill.get("product") or {}).get("symbol", "UNKNOWN")
        created_at = fill.get("created_at", "")
        try:
            fill_date = _parse_date(str(created_at))
        except ValueError:
            fill_date = date.today()
        key = f"{symbol}_{fill_date.isoformat()}"
        side = str(fill.get("side", "")).lower()
        groups.setdefault(key, {"buy": [], "sell": [], "symbol": symbol, "date": fill_date})
        if side in ("buy", "sell"):
            groups[key][side].append(fill)

    trades: list[dict] = []

    for key, group in groups.items():
        symbol = group["symbol"]
        fill_date = group["date"]
        buys = group["buy"]
        sells = group["sell"]

        for buy, sell in zip(buys, sells):
            try:
                trades.append({
                    "date": fill_date,
                    "instrument": symbol,
                    "direction": "long",
                    "trade_type": "futures",
                    "entry_price": float(buy.get("price", 0)),
                    "exit_price": float(sell.get("price", 0)),
                    "quantity": float(buy.get("size", 0)),
                    "pnl": None,
                })
            except Exception as exc:
                errors.append(f"Delta: error pairing {symbol}: {exc}")

        # Unpaired buys (long with no close)
        for buy in buys[len(sells):]:
            try:
                trades.append({
                    "date": fill_date,
                    "instrument": symbol,
                    "direction": "long",
                    "trade_type": "futures",
                    "entry_price": float(buy.get("price", 0)),
                    "exit_price": 0.0,
                    "quantity": float(buy.get("size", 0)),
                    "pnl": None,
                })
            except Exception as exc:
                errors.append(f"Delta: error mapping buy {symbol}: {exc}")

        # Unpaired sells (short)
        for sell in sells[len(buys):]:
            try:
                trades.append({
                    "date": fill_date,
                    "instrument": symbol,
                    "direction": "short",
                    "trade_type": "futures",
                    "entry_price": float(sell.get("price", 0)),
                    "exit_price": 0.0,
                    "quantity": float(sell.get("size", 0)),
                    "pnl": None,
                })
            except Exception as exc:
                errors.append(f"Delta: error mapping sell {symbol}: {exc}")

    return trades, errors


_BROKER_FETCHERS = {
    "dhan": _fetch_dhan,
    "upstox": _fetch_upstox,
    "angelone": _fetch_angelone,
    "delta": _fetch_delta,
}

VALID_BROKERS = set(_BROKER_FETCHERS.keys())


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@router.get("", response_model=List[BrokerConnectionResponse])
def list_broker_connections(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List all broker connections for the authenticated user (no credentials returned)."""
    return (
        db.query(BrokerConnection)
        .filter(BrokerConnection.user_id == current_user.id)
        .order_by(BrokerConnection.created_at.desc())
        .all()
    )


@router.post("/connect", response_model=BrokerConnectionResponse, status_code=status.HTTP_201_CREATED)
def connect_broker(
    data: BrokerConnectRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create or update a broker connection (one active connection per broker per user)."""
    broker = data.broker.lower().strip()
    if broker not in VALID_BROKERS:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Unsupported broker '{broker}'. Supported: {sorted(VALID_BROKERS)}",
        )

    existing = (
        db.query(BrokerConnection)
        .filter(
            BrokerConnection.user_id == current_user.id,
            BrokerConnection.broker == broker,
        )
        .first()
    )

    creds_json = json.dumps(data.credentials)

    if existing:
        existing.credentials = creds_json
        existing.is_active = True
        db.commit()
        db.refresh(existing)
        return existing

    conn = BrokerConnection(
        user_id=current_user.id,
        broker=broker,
        credentials=creds_json,
        is_active=True,
    )
    db.add(conn)
    db.commit()
    db.refresh(conn)
    return conn


@router.delete("/{broker_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_broker_connection(
    broker_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Remove a broker connection."""
    conn = (
        db.query(BrokerConnection)
        .filter(BrokerConnection.id == broker_id, BrokerConnection.user_id == current_user.id)
        .first()
    )
    if not conn:
        raise HTTPException(status_code=404, detail="Broker connection not found")
    db.delete(conn)
    db.commit()


@router.post("/{broker_id}/sync")
def sync_broker(
    broker_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Fetch trades from the broker API and save new ones to the database.

    Returns ``{synced, skipped, errors}``.
    """
    conn = (
        db.query(BrokerConnection)
        .filter(BrokerConnection.id == broker_id, BrokerConnection.user_id == current_user.id)
        .first()
    )
    if not conn:
        raise HTTPException(status_code=404, detail="Broker connection not found")
    if not conn.is_active:
        raise HTTPException(status_code=400, detail="Broker connection is inactive")

    fetcher = _BROKER_FETCHERS.get(conn.broker)
    if fetcher is None:
        raise HTTPException(status_code=400, detail=f"No sync implementation for broker '{conn.broker}'")

    try:
        creds = json.loads(conn.credentials)
    except (ValueError, TypeError):
        raise HTTPException(status_code=500, detail="Stored credentials are malformed JSON")

    try:
        raw_trades, errors = fetcher(creds)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Broker fetch failed: {exc}")

    synced, skipped = _save_trades(db, current_user.id, raw_trades)

    # Update last_synced_at regardless of errors so the user sees the attempt time
    conn.last_synced_at = datetime.utcnow()
    db.commit()

    return {"synced": synced, "skipped": skipped, "errors": errors}
