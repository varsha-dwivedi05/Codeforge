import hashlib
import secrets
from datetime import datetime, timedelta, timezone
from typing import Dict


class OTPService:
    def __init__(self):
        self._store: Dict[str, dict] = {}
        self._cooldowns: Dict[str, datetime] = {}

    def generate_otp(self, length: int = 6) -> str:
        return str(secrets.randbelow(10 ** length)).zfill(length)

    def hash_otp(self, otp: str) -> str:
        return hashlib.sha256(otp.encode()).hexdigest()

    def can_request_otp(self, email: str) -> bool:
        key = f"cooldown:{email}"
        now = datetime.now(timezone.utc)
        if key in self._cooldowns:
            if now - self._cooldowns[key] < timedelta(minutes=1):
                return False
        self._cooldowns[key] = now
        return True

    def store_otp(self, email: str, otp: str, purpose: str, ttl_minutes: int = 5) -> None:
        key = f"{email}:{purpose}"
        self._store[key] = {
            "hash": self.hash_otp(otp),
            "purpose": purpose,
            "attempts": 0,
            "used": False,
            "expires_at": datetime.now(timezone.utc) + timedelta(minutes=ttl_minutes),
        }

    def verify_otp(self, email: str, otp_input: str, purpose: str) -> dict:
        key = f"{email}:{purpose}"
        data = self._store.get(key)

        if not data:
            return {"success": False, "message": "No OTP found. Request a new one."}
        if data["used"]:
            return {"success": False, "message": "OTP already used."}
        if datetime.now(timezone.utc) > data["expires_at"]:
            return {"success": False, "message": "OTP expired. Request a new one."}
        if data["attempts"] >= 5:
            data["used"] = True
            return {"success": False, "message": "Too many attempts. Request a new OTP."}
        if data["hash"] != self.hash_otp(otp_input):
            data["attempts"] += 1
            remaining = 5 - data["attempts"]
            return {"success": False, "message": f"Invalid OTP. {remaining} attempts remaining."}

        data["used"] = True
        return {"success": True, "message": "OTP verified successfully."}


otp_service = OTPService()