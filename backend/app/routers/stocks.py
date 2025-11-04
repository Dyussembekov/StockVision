from fastapi import APIRouter, Query
from app.models.schemas import StockHistoryResponse
from app.services.data_fetcher import get_history

router = APIRouter(prefix="/stocks", tags=["stocks"])

@router.get("/{symbol}", response_model=StockHistoryResponse)
def get_stock_history(
    symbol: str,
    range: str = Query("1y", description="1m,3m,6m,1y,2y,5y,10y,ytd,max"),
    interval: str = Query("1d", description="1d,1wk,1mo,1h"),
):
    return get_history(symbol, range, interval)
