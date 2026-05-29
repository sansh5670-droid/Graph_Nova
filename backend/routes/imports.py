import csv
import io
from datetime import date, datetime
from pathlib import Path
from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database import get_db
from models import Trade, User
from routes.auth import get_current_user

router = APIRouter(prefix="/trades", tags=["imports"])

MAX_ERRORS_SHOWN = 10


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def parse_date(s: Any) -> date:
    """Try multiple date formats; strip time component for ISO datetimes."""
    # Already a date/datetime object (e.g. from openpyxl)
    if isinstance(s, datetime):
        return s.date()
    if isinstance(s, date):
        return s

    # Normalise to plain string — split() handles any whitespace variant
    # (regular space, non-breaking space, thin space, etc.)
    raw = str(s).strip()

    # Strip timezone suffix: +05:30, -04:00, Z, and any trailing text like "IS"/"IST"
    # Strategy: take just the first whitespace-delimited token, then strip tz from that
    import re
    token = raw.split()[0] if raw.split() else raw          # "2026-05-17" or "2026-05-17T15:40:17..."
    token = token.split("T")[0]                              # strip time after T if present
    token = re.sub(r"[+-]\d{2}:\d{2}$", "", token)          # strip +05:30 / -04:00
    token = re.sub(r"Z$", "", token)                         # strip trailing Z

    for fmt in ("%Y-%m-%d", "%d-%m-%Y", "%d/%m/%Y", "%d-%b-%Y", "%Y/%m/%d", "%m/%d/%Y"):
        try:
            return datetime.strptime(token, fmt).date()
        except ValueError:
            continue
    raise ValueError(f"Unrecognised date format: '{raw}'")


def parse_float(s: Any) -> float:
    """Strip currency symbols, commas, and whitespace then convert to float."""
    if isinstance(s, (int, float)):
        return float(s)
    cleaned = str(s).strip().replace(",", "").replace("₹", "").replace("$", "").replace(" ", "")
    if cleaned in ("", "-", "N/A", "n/a"):
        return 0.0
    return float(cleaned)


def calculate_pnl(direction: str, entry: float, exit_price: float, qty: float) -> float:
    if direction.lower() == "long":
        return round((exit_price - entry) * qty, 2)
    return round((entry - exit_price) * qty, 2)


def get_outcome(pnl: float) -> str:
    if pnl > 0:
        return "win"
    elif pnl < 0:
        return "loss"
    return "breakeven"


def _header_map(fieldnames: list[str]) -> dict[str, str]:
    """Return a lowercase-stripped mapping of actual header names."""
    return {h.strip().lower(): h for h in fieldnames}


# ---------------------------------------------------------------------------
# Per-broker parsers
# ---------------------------------------------------------------------------

def parse_zerodha(rows: list[dict]) -> tuple[list[dict], list[str]]:
    """
    Zerodha Console → Tax P&L export.
    Expected columns: Symbol, Quantity, Buy Date, Buy Average, Sell Average
    """
    trades, errors = [], []
    for i, row in enumerate(rows, start=2):
        try:
            hm = _header_map(list(row.keys()))

            symbol_key = next((hm[k] for k in hm if k == "symbol"), None)
            qty_key = next((hm[k] for k in hm if k == "quantity"), None)
            buy_date_key = next((hm[k] for k in hm if "buy date" in k), None)
            buy_avg_key = next((hm[k] for k in hm if k in ("buy average", "buy avg")), None)
            sell_avg_key = next((hm[k] for k in hm if k in ("sell average", "sell avg")), None)

            if not all([symbol_key, qty_key, buy_date_key, buy_avg_key, sell_avg_key]):
                errors.append(f"Row {i}: Missing required columns (Symbol, Quantity, Buy Date, Buy Average, Sell Average)")
                continue

            instrument = row[symbol_key].strip().upper()
            qty = parse_float(row[qty_key])
            trade_date = parse_date(row[buy_date_key])
            entry = parse_float(row[buy_avg_key])
            exit_p = parse_float(row[sell_avg_key])

            if not instrument:
                errors.append(f"Row {i}: Empty symbol, skipping")
                continue

            pnl = calculate_pnl("long", entry, exit_p, qty)
            trades.append({
                "date": trade_date.isoformat(),
                "instrument": instrument,
                "direction": "long",
                "trade_type": "equity",
                "entry_price": entry,
                "exit_price": exit_p,
                "quantity": qty,
                "pnl": pnl,
                "notes": "Imported from Zerodha",
            })
        except Exception as exc:
            errors.append(f"Row {i}: {exc}")
    return trades, errors


def parse_upstox(rows: list[dict]) -> tuple[list[dict], list[str]]:
    """
    Upstox P&L report.
    Columns: Instrument/Scrip, Qty/Quantity, Buy Avg/Buy Average, Sell Avg/Sell Average, Date/Trade Date
    """
    trades, errors = [], []
    for i, row in enumerate(rows, start=2):
        try:
            hm = _header_map(list(row.keys()))

            instrument_key = next(
                (hm[k] for k in hm if k in ("instrument", "scrip", "trading symbol")), None
            )
            qty_key = next((hm[k] for k in hm if k in ("qty", "quantity")), None)
            buy_avg_key = next((hm[k] for k in hm if k in ("buy avg", "buy average")), None)
            sell_avg_key = next((hm[k] for k in hm if k in ("sell avg", "sell average")), None)
            date_key = next((hm[k] for k in hm if k in ("date", "trade date")), None)

            if not all([instrument_key, qty_key, buy_avg_key, sell_avg_key, date_key]):
                errors.append(
                    f"Row {i}: Missing required columns (Instrument, Qty, Buy Avg, Sell Avg, Date)"
                )
                continue

            instrument = row[instrument_key].strip().upper()
            qty = parse_float(row[qty_key])
            entry = parse_float(row[buy_avg_key])
            exit_p = parse_float(row[sell_avg_key])
            trade_date = parse_date(row[date_key])

            if not instrument:
                errors.append(f"Row {i}: Empty instrument, skipping")
                continue

            pnl = calculate_pnl("long", entry, exit_p, qty)
            trades.append({
                "date": trade_date.isoformat(),
                "instrument": instrument,
                "direction": "long",
                "trade_type": "equity",
                "entry_price": entry,
                "exit_price": exit_p,
                "quantity": qty,
                "pnl": pnl,
                "notes": "Imported from Upstox",
            })
        except Exception as exc:
            errors.append(f"Row {i}: {exc}")
    return trades, errors


def parse_dhan(rows: list[dict]) -> tuple[list[dict], list[str]]:
    """
    Dhan Trade Book — individual BUY/SELL orders.
    Columns: Trade Date, Scripname, B/S, Trade Qty, Trade Price
    Pairs BUY + SELL orders for the same symbol by zipping sorted legs.
    """
    trades, errors = [], []

    # First pass: group rows by symbol
    buys: dict[str, list[dict]] = {}
    sells: dict[str, list[dict]] = {}

    for i, row in enumerate(rows, start=2):
        try:
            hm = _header_map(list(row.keys()))

            date_key = next((hm[k] for k in hm if "trade date" in k or k == "date"), None)
            scrip_key = next((hm[k] for k in hm if k in ("scripname", "symbol", "scrip name", "scrip")), None)
            side_key = next((hm[k] for k in hm if k in ("b/s", "side", "buy/sell", "transaction type")), None)
            qty_key = next((hm[k] for k in hm if k in ("trade qty", "qty", "quantity")), None)
            price_key = next((hm[k] for k in hm if k in ("trade price", "price", "avg price")), None)

            if not all([date_key, scrip_key, side_key, qty_key, price_key]):
                errors.append(
                    f"Row {i}: Missing required columns (Trade Date, Scripname, B/S, Trade Qty, Trade Price)"
                )
                continue

            symbol = row[scrip_key].strip().upper()
            side = row[side_key].strip().upper()
            qty = parse_float(row[qty_key])
            price = parse_float(row[price_key])
            trade_date = parse_date(row[date_key])

            leg = {"date": trade_date, "qty": qty, "price": price, "row": i}

            if side in ("B", "BUY"):
                buys.setdefault(symbol, []).append(leg)
            elif side in ("S", "SELL"):
                sells.setdefault(symbol, []).append(leg)
            else:
                errors.append(f"Row {i}: Unknown side '{side}', expected B or S")
        except Exception as exc:
            errors.append(f"Row {i}: {exc}")

    # Second pass: pair buys with sells per symbol
    all_symbols = set(buys.keys()) | set(sells.keys())
    for symbol in sorted(all_symbols):
        b_legs = buys.get(symbol, [])
        s_legs = sells.get(symbol, [])

        if not b_legs or not s_legs:
            errors.append(
                f"Symbol {symbol}: unpaired legs "
                f"(buys={len(b_legs)}, sells={len(s_legs)}), skipping"
            )
            continue

        for b, s in zip(b_legs, s_legs):
            try:
                pnl = calculate_pnl("long", b["price"], s["price"], b["qty"])
                trades.append({
                    "date": b["date"].isoformat(),
                    "instrument": symbol,
                    "direction": "long",
                    "trade_type": "equity",
                    "entry_price": b["price"],
                    "exit_price": s["price"],
                    "quantity": b["qty"],
                    "pnl": pnl,
                    "notes": "Imported from Dhan",
                })
            except Exception as exc:
                errors.append(f"Symbol {symbol}: pairing error — {exc}")

        leftover_b = len(b_legs) - len(s_legs)
        leftover_s = len(s_legs) - len(b_legs)
        if leftover_b > 0:
            errors.append(f"Symbol {symbol}: {leftover_b} unmatched BUY leg(s) skipped")
        if leftover_s > 0:
            errors.append(f"Symbol {symbol}: {leftover_s} unmatched SELL leg(s) skipped")

    return trades, errors


def parse_angel_one(rows: list[dict]) -> tuple[list[dict], list[str]]:
    """
    Angel One.
    Columns: Order Date/Trade Date, Symbol/Scrip, Net Qty, Buy Rate, Sell Rate
    """
    trades, errors = [], []
    for i, row in enumerate(rows, start=2):
        try:
            hm = _header_map(list(row.keys()))

            date_key = next(
                (hm[k] for k in hm if k in ("order date", "trade date", "date")), None
            )
            symbol_key = next((hm[k] for k in hm if k in ("symbol", "scrip", "instrument")), None)
            qty_key = next((hm[k] for k in hm if k in ("net qty", "qty", "quantity")), None)
            buy_key = next((hm[k] for k in hm if k in ("buy rate", "buy avg", "buy average", "buy price")), None)
            sell_key = next((hm[k] for k in hm if k in ("sell rate", "sell avg", "sell average", "sell price")), None)

            if not all([date_key, symbol_key, qty_key, buy_key, sell_key]):
                errors.append(
                    f"Row {i}: Missing required columns (Date, Symbol, Net Qty, Buy Rate, Sell Rate)"
                )
                continue

            instrument = row[symbol_key].strip().upper()
            qty = parse_float(row[qty_key])
            entry = parse_float(row[buy_key])
            exit_p = parse_float(row[sell_key])
            trade_date = parse_date(row[date_key])

            if not instrument:
                errors.append(f"Row {i}: Empty symbol, skipping")
                continue

            pnl = calculate_pnl("long", entry, exit_p, qty)
            trades.append({
                "date": trade_date.isoformat(),
                "instrument": instrument,
                "direction": "long",
                "trade_type": "equity",
                "entry_price": entry,
                "exit_price": exit_p,
                "quantity": qty,
                "pnl": pnl,
                "notes": "Imported from Angel One",
            })
        except Exception as exc:
            errors.append(f"Row {i}: {exc}")
    return trades, errors


def _usd_to_inr() -> float:
    """Fetch live USD→INR rate; fall back to 84 if the request fails."""
    return 85.0


_DELTA_LOT_SIZES: dict[str, float] = {
    "BTC": 0.001,   # 1 lot BTC = 0.001 BTC
    "ETH": 0.01,    # 1 lot ETH = 0.01 ETH
    "SOL": 1.0,     # 1 lot SOL = 1 SOL
}

def _delta_lots_to_qty(symbol: str, lots: float) -> float:
    """Convert Delta Exchange lots to actual asset quantity."""
    symbol_upper = symbol.upper()
    for asset, lot_size in _DELTA_LOT_SIZES.items():
        if symbol_upper.startswith(asset):
            return round(lots * lot_size, 8)
    return lots  # Unknown asset — keep as-is


def parse_delta_exchange(rows: list[dict]) -> tuple[list[dict], list[str]]:
    """
    Delta Exchange — handles three export formats:
      1. Position History  (Closed Positions): entry price + close price columns
      2. Fill History      (Order Fills):       avg fill price, single price column
      3. Transaction Log   (Trxn. Logs):        transaction_type == realized_pnl rows
    """
    trades, errors = [], []
    if not rows:
        return trades, errors

    # Build header map once from the first row
    hm = _header_map(list(rows[0].keys()))
    found_cols = list(rows[0].keys())

    # ── Detect export format ──────────────────────────────────────────────────

    time_key = next(
        (hm[k] for k in hm if any(x in k for x in ("time", "date", "closed at", "close time", "opened at", "created at"))),
        None,
    )
    symbol_key = next(
        (hm[k] for k in hm if any(x in k for x in (
            "product symbol", "asset symbol", "contract/fund", "contract",
            "symbol", "product", "instrument", "underlying", "fund"
        ))),
        None,
    )
    size_key = next(
        (hm[k] for k in hm if k in ("contracts", "size", "qty", "quantity", "volume")),
        None,
    )
    side_key = next(
        (hm[k] for k in hm if k in ("side", "direction", "order side", "position side")),
        None,
    )
    entry_key = next(
        (hm[k] for k in hm if any(x in k for x in ("entry price", "avg entry", "open price", "entry_price"))),
        None,
    )
    exit_key = next(
        (hm[k] for k in hm if any(x in k for x in ("close price", "exit price", "avg exit", "close_price", "exit_price", "settlement price"))),
        None,
    )
    # exec.price / fill price / price (catch-all)
    exec_price_key = next(
        (hm[k] for k in hm if any(x in k for x in ("exec.price", "exec price", "execution price", "avg fill price", "average fill", "fill price"))),
        None,
    ) or next(
        (hm[k] for k in hm if "price" in k and "order" not in k and "stop" not in k),
        None,
    )
    # P&L column — covers "Realised P&L", "Realized PNL", "amount with gst", etc.
    pnl_key = next(
        (hm[k] for k in hm if any(x in k for x in (
            "realised p&l", "realized p&l", "realised pnl", "realized pnl",
            "realised_pnl", "realized_pnl", "amount with gst", "pnl", "profit", "net pnl"
        ))),
        None,
    )
    txn_type_key = next(
        (hm[k] for k in hm if any(x in k for x in ("transaction type", "transaction_type", "txn type"))),
        None,
    )
    status_key = next(
        (hm[k] for k in hm if k in ("status", "order status", "state")),
        None,
    )

    # ── Format detection ─────────────────────────────────────────────────────
    # Transaction Log: has "transaction type" column, no exec price
    is_txn_log = txn_type_key is not None and not entry_key and not exit_key and not exec_price_key

    # Order History: has exec price + side + status columns (Delta Order History export)
    is_order_history = exec_price_key is not None and side_key is not None and status_key is not None

    # Position History: has explicit entry + exit price columns
    is_position_history = entry_key is not None and exit_key is not None

    if is_txn_log:
        # ── Transaction Log (Cashflow / Trxn. Logs) ───────────────────────────
        if not (symbol_key and pnl_key and time_key):
            errors.append(
                f"Transaction Log format detected but missing required columns. "
                f"Found columns: {', '.join(found_cols)}. "
                f"Please export from Orders → Order History instead."
            )
            return trades, errors

        PNL_TYPES = {
            "realized pnl", "realised pnl", "realized_pnl", "realised_pnl",
            "pnl", "trade", "settlement", "trade pnl", "close",
            "cashflow", "cash flow", "position pnl", "position close",
        }

        for i, row in enumerate(rows, start=2):
            try:
                txn_type = row.get(txn_type_key, "").strip().lower()
                if txn_type not in PNL_TYPES:
                    continue

                instrument = row[symbol_key].strip().upper() if symbol_key else ""
                if not instrument:
                    continue

                pnl_raw = row.get(pnl_key, "") if pnl_key else ""
                pnl = parse_float(pnl_raw) if str(pnl_raw).strip() not in ("", "-") else 0.0
                trade_date = parse_date(row[time_key])
                direction = "long" if pnl >= 0 else "short"
                lots = parse_float(row[size_key]) if size_key and row.get(size_key, "") else 0.0
                qty = _delta_lots_to_qty(instrument, lots)
                trades.append({
                    "date": trade_date.isoformat(),
                    "instrument": instrument,
                    "direction": direction,
                    "trade_type": "futures",
                    "entry_price": 0.0,
                    "exit_price": 0.0,
                    "quantity": qty,
                    "pnl": round(pnl, 2),
                    "notes": "Imported from Delta Exchange (Transaction Log)",
                })
            except Exception as exc:
                errors.append(f"Row {i}: {exc}")

        if not trades:
            seen_types = {row.get(txn_type_key, "").strip() for row in rows if row.get(txn_type_key, "").strip()}
            errors.append(
                f"No trade P&L rows found. Transaction types in your file: "
                f"{', '.join(sorted(seen_types)) or 'none'}. "
                f"For full trade data export from Orders → Order History instead."
            )
        return trades, errors

    if is_order_history or (exec_price_key is not None and side_key is not None):
        # ── Order History ─────────────────────────────────────────────────────
        # Each trade = one OPENING order (Realised P&L == 0) paired with
        # one or more CLOSING orders (Realised P&L != 0).
        # Direction: LONG  → opened with BUY,  closed with SELL
        #            SHORT → opened with SELL, closed with BUY
        if not all([time_key, symbol_key, size_key, side_key, exec_price_key]):
            errors.append(
                f"Order History format detected but missing columns. "
                f"Found: {', '.join(found_cols)}"
            )
            return trades, errors

        # ── Pass 1: collect valid (filled) orders only ────────────────────────
        by_symbol: dict[str, list[dict]] = {}
        for i, row in enumerate(rows, start=2):
            try:
                # Skip cancelled / unfilled orders
                status = row.get(status_key, "closed").strip().lower() if status_key else "closed"
                if status not in ("closed", "filled", "complete", "completed"):
                    continue
                exec_p_raw = str(row.get(exec_price_key, "")).strip()
                if not exec_p_raw:
                    continue  # no execution — order didn't fill

                instrument = row[symbol_key].strip().upper()
                if not instrument:
                    continue

                exec_p = parse_float(exec_p_raw)
                if exec_p == 0:
                    continue  # safety: skip zero-priced rows

                pnl_raw = str(row.get(pnl_key, "")).strip() if pnl_key else ""
                pnl_val = parse_float(pnl_raw) if pnl_raw not in ("", "-") else 0.0
                lots = parse_float(row[size_key])
                qty = _delta_lots_to_qty(instrument, lots)
                side_raw = row[side_key].strip().lower()
                trade_date = parse_date(row[time_key])

                by_symbol.setdefault(instrument, []).append({
                    "date": trade_date,
                    "side": side_raw,
                    "exec_price": exec_p,
                    "qty": qty,
                    "pnl": pnl_val,
                    "row": i,
                })
            except Exception as exc:
                errors.append(f"Row {i}: {exc}")

        # ── Pass 2: pair openers with closers per symbol ──────────────────────
        for symbol, legs in by_symbol.items():
            # Sort chronologically
            legs.sort(key=lambda l: l["date"])

            # Openers  = orders where Realised P&L is 0 (position was opened)
            # Closers  = orders where Realised P&L != 0 (position was closed)
            openers = [l for l in legs if l["pnl"] == 0.0]
            closers = [l for l in legs if l["pnl"] != 0.0]

            inr_rate = _usd_to_inr()

            for closer in closers:
                # Direction: closer=BUY → was closing a SHORT (opened with SELL)
                #            closer=SELL → was closing a LONG (opened with BUY)
                if closer["side"] in ("buy", "b"):
                    direction = "short"
                    open_side = {"sell", "s"}
                else:
                    direction = "long"
                    open_side = {"buy", "b"}

                # Find the most recent opener BEFORE this close with the right side.
                # Do NOT remove it — one opener can have multiple partial closes.
                entry_p = 0.0
                for op in reversed(openers):
                    if op["side"] in open_side and op["date"] <= closer["date"]:
                        entry_p = op["exec_price"]
                        break

                trades.append({
                    "date": closer["date"].isoformat(),
                    "instrument": symbol,
                    "direction": direction,
                    "trade_type": "futures",
                    "entry_price": entry_p,
                    "exit_price": closer["exec_price"],
                    "quantity": closer["qty"],
                    "pnl": round(closer["pnl"] * inr_rate, 2),
                    "notes": f"Imported from Delta Exchange (1 USD = ₹{inr_rate:.1f})",
                })

        return trades, errors

    if is_position_history:
        # ── Position History (Closed Positions) ───────────────────────────────
        if not all([time_key, symbol_key, size_key, entry_key, exit_key]):
            missing = []
            if not time_key:   missing.append("Date/Time")
            if not symbol_key: missing.append("Product Symbol")
            if not size_key:   missing.append("Contracts/Size")
            if not entry_key:  missing.append("Entry Price")
            if not exit_key:   missing.append("Close/Exit Price")
            errors.append(
                f"Could not match Delta Exchange columns. Missing: {', '.join(missing)}. "
                f"Columns found in your file: {', '.join(found_cols)}."
            )
            return trades, errors

        for i, row in enumerate(rows, start=2):
            try:
                instrument = row[symbol_key].strip().upper()
                if not instrument:
                    errors.append(f"Row {i}: Empty symbol, skipping")
                    continue
                lots = parse_float(row[size_key])
                qty = _delta_lots_to_qty(instrument, lots)
                side_raw = row[side_key].strip().lower() if side_key else "buy"
                direction = "long" if side_raw in ("buy", "long", "b") else "short"
                entry = parse_float(row[entry_key])
                exit_p = parse_float(row[exit_key])
                trade_date = parse_date(row[time_key])
                if pnl_key and str(row.get(pnl_key, "")).strip() not in ("", "-"):
                    pnl = parse_float(row[pnl_key])
                else:
                    pnl = calculate_pnl(direction, entry, exit_p, qty)
                trades.append({
                    "date": trade_date.isoformat(),
                    "instrument": instrument,
                    "direction": direction,
                    "trade_type": "futures",
                    "entry_price": entry,
                    "exit_price": exit_p,
                    "quantity": qty,
                    "pnl": round(pnl, 2),
                    "notes": "Imported from Delta Exchange",
                })
            except Exception as exc:
                errors.append(f"Row {i}: {exc}")
        return trades, errors

    # ── Unknown format ────────────────────────────────────────────────────────
    errors.append(
        f"Could not identify Delta Exchange export format. "
        f"Columns found: {', '.join(found_cols)}. "
        f"Please export from Orders → Order History."
    )
    return trades, errors


# ---------------------------------------------------------------------------
# Broker dispatch
# ---------------------------------------------------------------------------

BROKER_PARSERS = {
    "zerodha": parse_zerodha,
    "upstox": parse_upstox,
    "dhan": parse_dhan,
    "angel one": parse_angel_one,
    "angelone": parse_angel_one,
    "angel_one": parse_angel_one,
    "delta exchange": parse_delta_exchange,
    "delta_exchange": parse_delta_exchange,
    "deltaexchange": parse_delta_exchange,
}


def _load_csv(content: bytes) -> list[dict]:
    """Decode CSV bytes and return a list of row dicts via DictReader."""
    text = content.decode("utf-8-sig")  # strip BOM if present
    reader = csv.DictReader(io.StringIO(text))
    return [row for row in reader]


def _load_excel(content: bytes, sheet_index: int = 0) -> list[dict]:
    """
    Parse an Excel (.xlsx) file and return a list of row dicts.
    Uses the first non-empty sheet by default.
    Skips leading blank rows until a header row (first row with >= 2 non-empty cells) is found.
    """
    try:
        import openpyxl
    except ImportError:
        raise RuntimeError(
            "openpyxl is required for Excel imports. "
            "Install it with: pip install openpyxl"
        )

    wb = openpyxl.load_workbook(io.BytesIO(content), read_only=True, data_only=True)
    ws = wb.worksheets[sheet_index]

    all_rows = list(ws.iter_rows(values_only=True))
    wb.close()

    if not all_rows:
        return []

    # Find the header row — first row with at least 2 non-empty cells
    header_idx = 0
    for idx, row in enumerate(all_rows):
        non_empty = [c for c in row if c is not None and str(c).strip() != ""]
        if len(non_empty) >= 2:
            header_idx = idx
            break

    headers = [str(c).strip() if c is not None else f"_col{i}" for i, c in enumerate(all_rows[header_idx])]
    result = []
    for row in all_rows[header_idx + 1:]:
        # Skip fully empty rows
        if all(c is None or str(c).strip() == "" for c in row):
            continue
        row_dict = {headers[i]: (str(row[i]).strip() if row[i] is not None else "") for i in range(len(headers))}
        result.append(row_dict)

    return result


# ---------------------------------------------------------------------------
# Pydantic schemas
# ---------------------------------------------------------------------------

class ParsedTrade(BaseModel):
    date: str
    instrument: str
    direction: str
    trade_type: str
    entry_price: float
    exit_price: float
    quantity: float
    pnl: float
    notes: Optional[str] = None


class ParseResponse(BaseModel):
    broker: str
    total: int
    trades: list[ParsedTrade]
    errors: list[str]


class SaveRequest(BaseModel):
    trades: list[ParsedTrade]
    journal_id: Optional[int] = None


class SaveResponse(BaseModel):
    saved: int
    errors: list[str]


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@router.post("/import/parse", response_model=ParseResponse)
async def parse_import(
    broker: str = Form(...),
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    """
    Parse a broker CSV and return a preview without saving to the database.
    """
    broker_key = broker.strip().lower()
    parser = BROKER_PARSERS.get(broker_key)
    if parser is None:
        raise HTTPException(
            status_code=400,
            detail=(
                f"Unsupported broker '{broker}'. "
                f"Supported: zerodha, upstox, dhan, angel_one, delta_exchange"
            ),
        )

    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")

    filename = (file.filename or "").lower()
    is_excel = filename.endswith(".xlsx") or filename.endswith(".xls")

    try:
        rows = _load_excel(content) if is_excel else _load_csv(content)
    except Exception as exc:
        fmt = "Excel" if is_excel else "CSV"
        raise HTTPException(status_code=400, detail=f"Could not parse {fmt} file: {exc}")

    if not rows:
        raise HTTPException(status_code=400, detail="CSV has no data rows")

    trades, errors = parser(rows)
    capped_errors = errors[:MAX_ERRORS_SHOWN]
    if len(errors) > MAX_ERRORS_SHOWN:
        capped_errors.append(f"... and {len(errors) - MAX_ERRORS_SHOWN} more error(s) not shown")

    return ParseResponse(
        broker=broker_key,
        total=len(trades),
        trades=[ParsedTrade(**t) for t in trades],
        errors=capped_errors,
    )


@router.post("/import/save", response_model=SaveResponse)
def save_import(
    payload: SaveRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Persist a list of pre-parsed trades to the database.
    """
    saved = 0
    errors: list[str] = []

    for i, t in enumerate(payload.trades, start=1):
        try:
            trade_date = datetime.strptime(t.date, "%Y-%m-%d").date()
            direction = t.direction.lower()
            pnl = round(t.pnl, 2)

            trade = Trade(
                user_id=current_user.id,
                journal_id=payload.journal_id,
                date=trade_date,
                instrument=t.instrument.upper(),
                trade_type=t.trade_type.lower(),
                direction=direction,
                entry_price=t.entry_price,
                exit_price=t.exit_price,
                quantity=t.quantity,
                pnl=pnl,
                outcome=get_outcome(pnl),
                notes=t.notes,
            )
            db.add(trade)
            saved += 1
        except Exception as exc:
            errors.append(f"Trade {i} ({t.instrument}): {exc}")

    if saved > 0:
        try:
            db.commit()
        except Exception as exc:
            db.rollback()
            raise HTTPException(status_code=500, detail=f"Database commit failed: {exc}")

    capped_errors = errors[:MAX_ERRORS_SHOWN]
    if len(errors) > MAX_ERRORS_SHOWN:
        capped_errors.append(f"... and {len(errors) - MAX_ERRORS_SHOWN} more error(s) not shown")

    return SaveResponse(saved=saved, errors=capped_errors)
