import os
from typing import List

def _bool(val: str, default: bool) -> bool:
    if val is None:
        return default
    return val.lower() in ("1", "true", "yes", "on")

class Settings:
    ENV: str
    ALLOWED_ORIGINS: List[str]
    DATA_SOURCE: str
    CACHE_BACKEND: str
    SQLITE_PATH: str
    CACHE_TTL_SECONDS: int
    DEFAULT_CONFIDENCE: float
    MAX_HORIZON_DAYS: int
    PROPHET_ENABLED: bool

    def __init__(self) -> None:
        self.ENV = os.getenv("ENV", "dev")
        self.ALLOWED_ORIGINS = os.getenv(
            "ALLOWED_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173"
        ).split(",")
        self.DATA_SOURCE = os.getenv("DATA_SOURCE", "yf")
        self.CACHE_BACKEND = os.getenv("CACHE_BACKEND", "sqlite")
        self.SQLITE_PATH = os.getenv("SQLITE_PATH", "./data/cache.db")
        self.CACHE_TTL_SECONDS = int(os.getenv("CACHE_TTL_SECONDS", "3600"))
        self.DEFAULT_CONFIDENCE = float(os.getenv("DEFAULT_CONFIDENCE", "0.9"))
        self.MAX_HORIZON_DAYS = int(os.getenv("MAX_HORIZON_DAYS", "90"))
        self.PROPHET_ENABLED = _bool(os.getenv("PROPHET_ENABLED", "true"), True)
