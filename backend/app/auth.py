import hashlib
import hmac
import secrets
from datetime import datetime, timezone, timedelta

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app import models
from app.config import settings
from app.database import get_db

ALGORITHM = "HS256"
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")

def hash_password(password: str) -> str:
  salt = secrets.token_hex(16)
  dk = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), 100_000)
  return f"{salt}${dk.hex()}"

def verify_password(plain_password: str, stored_hash: str) -> bool:
  try:
    salt, expected_hex = stored_hash.split("$", 1)
  except ValueError:
    return False
  dk = hashlib.pbkdf2_hmac("sha256", plain_password.encode(), salt.encode(), 100_000)
  return hmac.compare_digest(dk.hex(), expected_hex)

def create_access_token(user_id: int) -> str:
  expire = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
  payload = {
    "sub": str(user_id),
    "exp": expire,
  }
  return jwt.encode(payload, settings.SECRET_KEY, algorithm=ALGORITHM)


def get_current_user(
  token: str = Depends(oauth2_scheme),
  db: Session = Depends(get_db),
) -> models.User:
  credentials_error = HTTPException(
    status_code=status.HTTP_401_UNAUTHORIZED,
    detail="Could not validate credentials.",
    headers={"WWW-Authenticate": "Bearer"}
  )
  try:
    payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[ALGORITHM])
    user_id = int(payload.get("sub"))
  except (jwt.PyJWTError, TypeError, ValueError):
    raise credentials_error

  user = db.query(models.User).filter(models.User.id == user_id).first()
  if not user:
    raise credentials_error
  return user