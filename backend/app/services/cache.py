import os, json, sqlite3, time
from pathlib import Path
from typing import Optional

class SqliteCache:
    def __init__(self, db_path: str) -> None:
        self.db_path = db_path
        Path(os.path.dirname(db_path) or ".").mkdir(parents=True, exist_ok=True)
        self._init_db()

    def _init_db(self):
        con = sqlite3.connect(self.db_path)
        try:
            con.execute("""
            CREATE TABLE IF NOT EXISTS kv_cache (
              k TEXT PRIMARY KEY,
              v TEXT NOT NULL,
              stored_at INTEGER NOT NULL
            )
            """)
            con.commit()
        finally:
            con.close()

    def get(self, key: str, ttl_seconds: int) -> Optional[str]:
        con = sqlite3.connect(self.db_path)
        try:
            cur = con.execute("SELECT v, stored_at FROM kv_cache WHERE k = ?", (key,))
            row = cur.fetchone()
            if not row:
                return None
            v, stored_at = row
            if int(time.time()) - stored_at > ttl_seconds:
                # expired
                return None
            return v
        finally:
            con.close()

    def set(self, key: str, value: str):
        con = sqlite3.connect(self.db_path)
        try:
            con.execute(
                "INSERT OR REPLACE INTO kv_cache(k, v, stored_at) VALUES(?, ?, ?)",
                (key, value, int(time.time()))
            )
            con.commit()
        finally:
            con.close()
