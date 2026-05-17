from fastapi import APIRouter
import yfinance as yf
import time

router = APIRouter(prefix="/market", tags=["market"])

SYMBOLS = [
    {"name": "NIFTY 50",    "yf": "^NSEI"},
    {"name": "BANKNIFTY",   "yf": "^NSEBANK"},
    {"name": "SENSEX",      "yf": "^BSESN"},
    {"name": "FINNIFTY",    "yf": "^CNXFIN"},
    {"name": "INDIA VIX",   "yf": "^INDIAVIX"},
    {"name": "RELIANCE",    "yf": "RELIANCE.NS"},
    {"name": "TCS",         "yf": "TCS.NS"},
    {"name": "HDFC BANK",   "yf": "HDFCBANK.NS"},
    {"name": "INFY",        "yf": "INFY.NS"},
    {"name": "ICICI BANK",  "yf": "ICICIBANK.NS"},
    {"name": "SBIN",        "yf": "SBIN.NS"},
    {"name": "ITC",         "yf": "ITC.NS"},
    {"name": "TATAMOTORS",  "yf": "TATAMOTORS.NS"},
    {"name": "ADANIENT",    "yf": "ADANIENT.NS"},
    {"name": "LT",          "yf": "LT.NS"},
    {"name": "AXISBANK",    "yf": "AXISBANK.NS"},
    {"name": "WIPRO",       "yf": "WIPRO.NS"},
]

_cache = {"data": None, "ts": 0}
CACHE_TTL = 30  # seconds


def _fetch():
    syms = " ".join(s["yf"] for s in SYMBOLS)
    batch = yf.Tickers(syms)
    results = []
    for s in SYMBOLS:
        try:
            fi = batch.tickers[s["yf"]].fast_info
            price = fi.last_price
            prev = fi.previous_close
            if price is None or prev is None or prev == 0:
                continue
            chg = price - prev
            pct = (chg / prev) * 100
            results.append({
                "name": s["name"],
                "price": round(price, 2),
                "change": round(abs(chg), 2),
                "change_pct": round(abs(pct), 2),
                "up": chg >= 0,
            })
        except Exception:
            continue
    return results


@router.get("/quotes")
def get_quotes():
    now = time.time()
    if _cache["data"] and now - _cache["ts"] < CACHE_TTL:
        return _cache["data"]
    try:
        quotes = _fetch()
        if quotes:
            _cache["data"] = {"quotes": quotes, "cached_at": int(now)}
            _cache["ts"] = now
            return _cache["data"]
    except Exception:
        pass
    # Return stale cache rather than an error
    if _cache["data"]:
        return _cache["data"]
    return {"quotes": [], "cached_at": int(now)}
