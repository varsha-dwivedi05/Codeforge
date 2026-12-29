from fastapi import HTTPException
from datetime import datetime, timedelta


class RateLimiter:
    def __init__(self):
        self.requests = {}

    def _prune(self, now: datetime):
        cutoff = now - timedelta(minutes=1)
        expired_keys = []
        for k, timestamps in self.requests.items():
            kept = [t for t in timestamps if t > cutoff]
            if kept:
                self.requests[k] = kept
            else:
                expired_keys.append(k)
        for k in expired_keys:
            del self.requests[k]

    def check(self, key: str, limit: int = 60):
        now = datetime.now()
        if len(self.requests) > 500:
            self._prune(now)

        cutoff = now - timedelta(minutes=1)
        recent = [t for t in self.requests.get(key, []) if t > cutoff]

        if len(recent) >= limit:
            self.requests[key] = recent
            raise HTTPException(status_code=429, detail="Too many requests. Please slow down.")

        recent.append(now)
        self.requests[key] = recent


rate_limiter = RateLimiter()