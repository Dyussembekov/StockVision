from typing import List, Optional
from pydantic import BaseModel

class OHLCV(BaseModel):
    date: str
    open: float
    high: float
    low: float
    close: float
    volume: Optional[float] = None

class StockHistoryResponse(BaseModel):
    symbol: str
    currency: str
    range: str
    interval: str
    data: List[OHLCV]
    last_updated: str

class ForecastPoint(BaseModel):
    date: str
    yhat: float
    yhat_lower: float
    yhat_upper: float

class ForecastResponse(BaseModel):
    symbol: str
    model: str
    horizon: int
    train_range: str
    pred: List[ForecastPoint]
