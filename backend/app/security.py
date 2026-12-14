import base64
import hashlib
import hmac
import os
import time

from fastapi import Depends, Header, HTTPException
from sqlalchemy.orm import Session

from .db import get_db
from .models import User

_secret = os.getenv("TAPAK_SECRET")
if not _secret and os.getenv("TAPAK_ENV") == "production":
    raise RuntimeError("TAPAK_SECRET wajib diisi di produksi")
SECRET = (_secret or "dev-secret-hanya-untuk-lokal").encode()
TOKEN_TTL = 60 * 60 * 24 * 7


def hash_password(password: str, salt: bytes | None = None) -> str:
    salt = salt or os.urandom(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 120_000)
    return f"{salt.hex()}${digest.hex()}"


def verify_password(password: str, stored: str) -> bool:
    salt_hex, digest_hex = stored.split("$")
    check = hash_password(password, bytes.fromhex(salt_hex)).split("$")[1]
    return hmac.compare_digest(check, digest_hex)


def make_token(user_id: int) -> str:
    payload = f"{user_id}.{int(time.time()) + TOKEN_TTL}"
    sig = hmac.new(SECRET, payload.encode(), hashlib.sha256).hexdigest()
    return base64.urlsafe_b64encode(f"{payload}.{sig}".encode()).decode()


def read_token(token: str) -> int | None:
    try:
        uid, exp, sig = base64.urlsafe_b64decode(token.encode()).decode().split(".")
    except Exception:
        return None
    expected = hmac.new(SECRET, f"{uid}.{exp}".encode(), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, sig) or int(exp) < time.time():
        return None
    return int(uid)


def current_user(authorization: str = Header(default=""), db: Session = Depends(get_db)) -> User:
    token = authorization.removeprefix("Bearer ").strip()
    uid = read_token(token) if token else None
    user = db.get(User, uid) if uid else None
    if not user or not user.active:
        raise HTTPException(401, "Sesi tidak valid, silakan masuk lagi")
    return user


def fid(user: User) -> int:
    return user.acting_id or user.id


def require_admin(user: User = Depends(current_user)) -> User:
    if user.role != "pendana" or (user.staff_role or "admin") != "admin":
        raise HTTPException(403, "Hanya admin lembaga yang boleh melakukan ini")
    return user


def require_role(*roles: str):
    def dep(user: User = Depends(current_user)) -> User:
        if user.role not in roles:
            raise HTTPException(403, "Peran tidak diizinkan")
        return user

    return dep
