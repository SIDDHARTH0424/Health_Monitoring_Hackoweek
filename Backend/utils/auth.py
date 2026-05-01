"""
Authentication & Authorization Service
JWT tokens + Role-Based Access Control (RBAC)
Roles: user, admin
"""
import os
from datetime import datetime, timedelta
from typing import Optional
from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi import HTTPException, Depends, status
from fastapi.security import OAuth2PasswordBearer

SECRET_KEY = os.environ.get("JWT_SECRET", "dev-secret-change-in-production-please")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")

# ── Simulated user DB (replace with Firestore in production) ──────────────────
FAKE_USERS_DB = {
    "alice@health.com": {
        "user_id": "user_001",
        "email": "alice@health.com",
        "name": "Alice",
        "hashed_password": pwd_context.hash("alice123"),
        "role": "user",
    },
    "bob@health.com": {
        "user_id": "user_002",
        "email": "bob@health.com",
        "name": "Bob",
        "hashed_password": pwd_context.hash("bob123"),
        "role": "user",
    },
    "admin@health.com": {
        "user_id": "admin_001",
        "email": "admin@health.com",
        "name": "Admin",
        "hashed_password": pwd_context.hash("admin123"),
        "role": "admin",
    },
}


def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)


def authenticate_user(email: str, password: str) -> Optional[dict]:
    user = FAKE_USERS_DB.get(email)
    if not user or not verify_password(password, user["hashed_password"]):
        return None
    return user


def create_access_token(data: dict, expires_delta: timedelta = None) -> str:
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def decode_token(token: str) -> dict:
    try:
        return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except JWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")


async def get_current_user(token: str = Depends(oauth2_scheme)) -> dict:
    payload = decode_token(token)
    email = payload.get("sub")
    user = FAKE_USERS_DB.get(email)
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user


async def require_admin(current_user: dict = Depends(get_current_user)) -> dict:
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user


async def require_user(current_user: dict = Depends(get_current_user)) -> dict:
    return current_user
