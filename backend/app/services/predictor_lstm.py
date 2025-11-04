from typing import Optional
import numpy as np
import pandas as pd

def forecast_lstm(y: pd.Series, h: int, window: int = 60) -> pd.DataFrame:
    try:
        import tensorflow as tf
        from tensorflow.keras import Sequential
        from tensorflow.keras.layers import LSTM, Dense
        from sklearn.preprocessing import MinMaxScaler
    except Exception as e:
        raise RuntimeError(f"LSTM backend not available: {e}")

    values = y.values.reshape(-1,1)
    scaler = MinMaxScaler()
    scaled = scaler.fit_transform(values)

    X, Y = [], []
    for i in range(window, len(scaled)):
        X.append(scaled[i-window:i, 0])
        Y.append(scaled[i, 0])
    X, Y = np.array(X), np.array(Y)
    X = np.reshape(X, (X.shape[0], X.shape[1], 1))

    model = Sequential([
        LSTM(50, return_sequences=True, input_shape=(X.shape[1], 1)),
        LSTM(50),
        Dense(1)
    ])
    model.compile(optimizer="adam", loss="mse")
    model.fit(X, Y, epochs=10, batch_size=32, verbose=0)

    last_window = scaled[-window:, 0].tolist()
    preds = []
    for _ in range(h):
        x = np.array(last_window[-window:]).reshape((1, window, 1))
        yhat = float(model.predict(x, verbose=0)[0][0])
        preds.append(yhat)
        last_window.append(yhat)

    inv = scaler.inverse_transform(np.array(preds).reshape(-1,1)).flatten()
    df = pd.DataFrame({"yhat": inv})
    diffs = np.diff(values.flatten()[-21:])
    std = float(np.std(diffs)) if diffs.size else 1.0
    df["yhat_lower"] = df["yhat"] - 1.96*std
    df["yhat_upper"] = df["yhat"] + 1.96*std
    return df
