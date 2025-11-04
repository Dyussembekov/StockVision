# backend/app/services/predictor_arima.py
from typing import Tuple
import warnings
import numpy as np
import pandas as pd
from statsmodels.tsa.statespace.sarimax import SARIMAX

warnings.filterwarnings("ignore", category=UserWarning)

def _naive_forecast(y: pd.Series, h: int):
    """Простой фолбэк: держим последнюю цену, доверительный коридор по std диффов."""
    y = pd.Series(y.astype(float).values)
    last = float(y.iloc[-1])
    diffs = y.diff().dropna()
    std = float(diffs.std() or 1.0)
    yhat = np.full(h, last, dtype=float)
    lower = yhat - 1.96 * std
    upper = yhat + 1.96 * std
    out = pd.DataFrame({"yhat": yhat, "yhat_lower": lower, "yhat_upper": upper})
    out.index = pd.RangeIndex(1, h + 1)
    return out

def _fit_best_arima(y: pd.Series) -> Tuple[object, Tuple[int,int,int]]:
    # Приводим к простому pd.Series с RangeIndex — меньше сюрпризов
    y = pd.Series(y.astype(float).values)
    # Короткая сетка порядков + отключаем строгие ограничения
    candidates = [(1,1,1), (2,1,1), (1,1,2), (2,1,2)]
    best_aic = np.inf
    best_model = None
    best_order = None
    for order in candidates:
        try:
            model = SARIMAX(
                y,
                order=order,
                enforce_stationarity=False,
                enforce_invertibility=False,
                # на всякий случай
                simple_differencing=False,
            )
            res = model.fit(disp=False)
            if res.aic < best_aic:
                best_aic = res.aic
                best_model = res
                best_order = order
        except Exception:
            continue
    return best_model, best_order

def forecast_arima(y: pd.Series, h: int, conf: float) -> pd.DataFrame:
    y = pd.Series(y.astype(float).values)
    if len(y) < 30:
        # отдаём «корректно маловато данных» — роутер превратит в 422
        raise ValueError("Not enough data for ARIMA")

    # Пробуем подбирать ARIMA
    model, order = _fit_best_arima(y)
    if model is None:
        # полный фолбэк — без 500
        return _naive_forecast(y, h)

    alpha = 1.0 - conf
    try:
        pred = model.get_forecast(steps=h)
        mean = np.asarray(pred.predicted_mean, dtype=float)
        ci = pred.conf_int(alpha=alpha)
        lower = np.asarray(ci.iloc[:, 0], dtype=float)
        upper = np.asarray(ci.iloc[:, 1], dtype=float)

        out = pd.DataFrame({"yhat": mean, "yhat_lower": lower, "yhat_upper": upper})
        out.index = pd.RangeIndex(1, h + 1)
        return out
    except Exception:
        return _naive_forecast(y, h)
