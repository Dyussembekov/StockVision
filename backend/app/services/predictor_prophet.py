from typing import Optional
import pandas as pd

def forecast_prophet(y: pd.Series, h: int, conf: float) -> pd.DataFrame:
    try:
        from prophet import Prophet
    except Exception as e:
        raise RuntimeError(f"Prophet is not available: {e}")

    df = pd.DataFrame({"ds": y.index.tz_localize(None), "y": y.values})
    m = Prophet(interval_width=conf, daily_seasonality=True, weekly_seasonality=True, yearly_seasonality=True)
    m.fit(df)
    future = m.make_future_dataframe(periods=h, freq="B")
    fcst = m.predict(future).tail(h)[["ds","yhat","yhat_lower","yhat_upper"]].copy()
    fcst["ds"] = fcst["ds"].dt.date.astype(str)
    return fcst.rename(columns={"ds":"date"})
