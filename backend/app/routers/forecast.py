from typing import List, Literal
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field
import pandas as pd

from app.core.config import Settings
from app.services.data_fetcher import get_history_for_model
from app.services.predictor_arima import forecast_arima

try:
    from app.services.predictor_prophet import forecast_prophet
    _HAS_PROPHET = True
except Exception:
    _HAS_PROPHET = False

try:
    from app.services.predictor_lstm import forecast_lstm  
    _HAS_LSTM = True
except Exception:
    _HAS_LSTM = False

settings = Settings()
router = APIRouter()

class ForecastPoint(BaseModel):
    date: str
    yhat: float
    yhat_lower: float
    yhat_upper: float

class ForecastResponse(BaseModel):
    symbol: str
    model: Literal["arima", "prophet", "lstm"]
    horizon: int = Field(..., gt=0, le=365)
    conf: float = Field(..., gt=0.0, lt=1.0)
    range: str
    interval: Literal["1d", "1wk", "1mo", "1h"]
    pred: List[ForecastPoint]

_FREQ_MAP = {
    "1d": "D",
    "1wk": "W",
    "1mo": "MS", 
    "1h": "H",
}

def _future_dates(last_ts: pd.Timestamp, interval: str, h: int) -> List[str]:
    """Строим h будущих дат, исходя из последней даты ряда и шага интервала."""
    freq = _FREQ_MAP.get(interval, "D")
    start = last_ts + pd.tseries.frequencies.to_offset(freq)
    rng = pd.date_range(start=start, periods=h, freq=freq)
    # Возвращаем ISO-даты (для часов тоже ок — фронту достаточно YYYY-MM-DD)
    return [d.date().isoformat() for d in rng]

def _validate_conf(conf: float) -> float:
    if not (0.5 <= conf < 1.0):
        # чтобы не ломать статистику, ограничим адекватными значениями
        raise HTTPException(status_code=422, detail="conf must be in [0.5, 1.0)")
    return conf

# ---------- Эндпоинт ----------

@router.get("/forecast/{symbol}", response_model=ForecastResponse)
def forecast_symbol(
    symbol: str,
    model: Literal["arima", "prophet", "lstm"] = Query("arima"),
    h: int = Query(30, ge=1, le=365),
    conf: float = Query(0.9),
    prange: str = Query("1y", alias="range"),
    interval: Literal["1d", "1wk", "1mo", "1h"] = Query("1d"),
):

    conf = _validate_conf(conf)

    y: pd.Series = get_history_for_model(symbol, prange_ui=prange, interval=interval)
    if y is None or y.empty:
        raise HTTPException(status_code=404, detail="No data for the symbol/period")

    if not isinstance(y.index, pd.DatetimeIndex):
        y.index = pd.to_datetime(y.index, errors="coerce")
        y = y[~y.index.isna()]
    if y.empty:
        raise HTTPException(status_code=404, detail="No data after index normalization")

    last_ts = pd.Timestamp(y.index[-1])

    try:
        if model == "prophet":
            if not settings.PROPHET_ENABLED or not _HAS_PROPHET:
                raise HTTPException(status_code=501, detail="Prophet disabled by config")
            df = forecast_prophet(y, h, conf)
            rows = [
                ForecastPoint(
                    date=str(row["date"]),
                    yhat=float(row["yhat"]),
                    yhat_lower=float(row["yhat_lower"]),
                    yhat_upper=float(row["yhat_upper"]),
                ) for _, row in df.iterrows()
            ]

        elif model == "arima":
            df = forecast_arima(y, h, conf)  
            future_dates = _future_dates(last_ts, interval, h)
            rows = [
                ForecastPoint(
                    date=future_dates[i],
                    yhat=float(df.iloc[i]["yhat"]),
                    yhat_lower=float(df.iloc[i]["yhat_lower"]),
                    yhat_upper=float(df.iloc[i]["yhat_upper"]),
                ) for i in range(h)
            ]

        elif model == "lstm":
            if not _HAS_LSTM:
                raise HTTPException(status_code=501, detail="LSTM is not available")
            try:
                df = forecast_lstm(y, h) 
            except RuntimeError as e:
                raise HTTPException(status_code=501, detail=str(e))
            future_dates = _future_dates(last_ts, interval, h)
            if "yhat_lower" not in df.columns or "yhat_upper" not in df.columns:
                df["yhat_lower"] = df["yhat"]
                df["yhat_upper"] = df["yhat"]
            rows = [
                ForecastPoint(
                    date=future_dates[i],
                    yhat=float(df.iloc[i]["yhat"]),
                    yhat_lower=float(df.iloc[i]["yhat_lower"]),
                    yhat_upper=float(df.iloc[i]["yhat_upper"]),
                ) for i in range(h)
            ]

        else:
            raise HTTPException(status_code=400, detail="Unknown model")

    except HTTPException:
        raise
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except RuntimeError as e:
        raise HTTPException(status_code=501, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Forecast error: {e}")

    return ForecastResponse(
        symbol=symbol.upper(),
        model=model,
        horizon=h,
        conf=conf,
        range=prange,
        interval=interval,
        pred=rows,
    )
