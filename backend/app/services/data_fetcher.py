import json
from typing import Dict, Any, Tuple
import pandas as pd
import yfinance as yf
from fastapi import HTTPException
from app.core.config import Settings
from app.services.cache import SqliteCache
from app.utils.dates import now_utc_iso

_settings = Settings()
_cache = SqliteCache(_settings.SQLITE_PATH)

_ALLOWED_RANGES_UI = {"1m","3m","6m","1y","2y","5y","10y","ytd","max"}
_PERIOD_MAP = {"1m": "1mo", "3m": "3mo", "6m": "6mo"}

_ALLOWED_INTERVALS = {"1d","1wk","1mo","1h"}

def _normalize_period_ui(prange: str) -> str:
    prange = prange.lower()
    if prange not in _ALLOWED_RANGES_UI:
        raise HTTPException(status_code=400, detail="Unsupported range")
    return _PERIOD_MAP.get(prange, prange)  
def _normalize_interval(interval: str) -> str:
    interval = interval.lower()
    if interval not in _ALLOWED_INTERVALS:
        raise HTTPException(status_code=400, detail="Unsupported interval")
    return interval

def _squeeze_columns(df: pd.DataFrame) -> pd.DataFrame:
    if isinstance(df.columns, pd.MultiIndex):
        df.columns = [c[0] if isinstance(c, tuple) else c for c in df.columns]
    return df

def _to_float_cell(x) -> float:
    import numpy as np
    if isinstance(x, pd.Series):
        return float(x.iloc[0])
    if isinstance(x, (list, tuple, np.ndarray)):
        return float(x[0])
    return float(x)

def _cache_key(symbol: str, prange_ui: str, interval: str) -> str:
    return f"stocks:{symbol.upper()}:{prange_ui}:{interval}"

def fetch_history_df(symbol: str, prange_ui: str, interval: str) -> Tuple[pd.DataFrame, str]:
    yf_period = _normalize_period_ui(prange_ui)
    interval = _normalize_interval(interval)

    if interval == "1h" and yf_period in {"5y","10y","max","2y"}:
        yf_period = "1y"

    try:
        df = yf.download(
            tickers=symbol,
            period=yf_period,
            interval=interval,
            auto_adjust=False,
            progress=False,
            threads=True,
        )
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Data source error: {e}")

    if df is None or df.empty:
        raise HTTPException(status_code=404, detail="Symbol not found or no data")

    if not isinstance(df.index, pd.DatetimeIndex):
        df.index = pd.to_datetime(df.index, errors="coerce")
    df = df[~df.index.isna()]
    df.index = pd.to_datetime(df.index, utc=True).tz_localize(None)

    df = _squeeze_columns(df)

    needed = {"Open","High","Low","Close"}
    if not needed.issubset(set(df.columns)):
        df.columns = [str(c).title() for c in df.columns]
        if not needed.issubset(set(df.columns)):
            raise HTTPException(status_code=502, detail="Unexpected columns from data source")
    currency = "USD"  
    return df, currency

def get_history(symbol: str, prange_ui: str, interval: str) -> Dict[str, Any]:
    key = _cache_key(symbol, prange_ui, interval)
    cached = _cache.get(key, _settings.CACHE_TTL_SECONDS)
    if cached:
        payload = json.loads(cached)
        payload["last_updated"] = now_utc_iso()
        return payload

    df, currency = fetch_history_df(symbol, prange_ui, interval)
    df = df.sort_index()

    rows = []
    for ts, row in df.iterrows():
        rows.append({
            "date": ts.date().isoformat(),
            "open": _to_float_cell(row["Open"]),
            "high": _to_float_cell(row["High"]),
            "low":  _to_float_cell(row["Low"]),
            "close": _to_float_cell(row["Close"]),
            "volume": _to_float_cell(row["Volume"]) if "Volume" in row else None,
        })

    payload = {
        "symbol": symbol.upper(),
        "currency": currency,
        "range": prange_ui,         
        "interval": interval,
        "data": rows,
        "last_updated": now_utc_iso(),
    }
    _cache.set(key, json.dumps(payload))
    return payload

def get_history_for_model(symbol: str, prange_ui: str = "1y", interval: str = "1d") -> pd.Series:
    df, _ = fetch_history_df(symbol, prange_ui, interval)
    df = df.sort_index()
    closes = df["Close"].astype(float)
    closes = closes.ffill().dropna()
    return closes
