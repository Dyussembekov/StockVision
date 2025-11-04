from datetime import datetime, timezone
import pandas as pd

def now_utc_iso() -> str:
    return datetime.now(timezone.utc).isoformat()

def next_business_days(start: pd.Timestamp, h: int) -> list[str]:
    # start: последняя дата ряда; мы хотим дни после неё
    start_plus = start + pd.offsets.BDay(1)
    rng = pd.bdate_range(start_plus, periods=h, freq="B")
    return [d.date().isoformat() for d in rng]
