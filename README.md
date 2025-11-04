# StockVision

Веб-сервис для просмотра и прогнозирования котировок (FastAPI + React + Tailwind + Plotly).  
Источник данных: Yahoo Finance (через `yfinance`). Модели прогноза: ARIMA (по умолчанию), Prophet (опционально).

## Запуск локально

### Backend
```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8001 --reload
