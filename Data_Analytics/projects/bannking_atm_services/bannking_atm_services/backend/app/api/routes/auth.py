from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Cookie, Depends, HTTPException, Request, Response
from slowapi import Limiter
from slowapi.util import get_remote_address
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.dependencies import get_current_user
from app.core.security import create_access_token, hash_password, new_refresh_token, token_digest, verify_password
from app.database.session import get_db
from app.models import RefreshToken, User
from app.models.entities import UserRole
from app.schemas.auth import AccessTokenOut, LoginIn, UserOut

router = APIRouter(prefix="/auth", tags=["authentication"])
limiter = Limiter(key_func=get_remote_address)


def set_refresh_cookie(response: Response, token: str):
    response.set_cookie("refresh_token", token, httponly=True, secure=settings.environment == "production", samesite="lax", max_age=settings.refresh_token_expire_days * 86400, path="/api/v1/auth")


@router.post("/login", response_model=AccessTokenOut)
@limiter.limit("10/minute")
def login(request: Request, body: LoginIn, response: Response, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == body.email.lower()))
    if not user or not user.is_active or not verify_password(body.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    raw_refresh = new_refresh_token()
    db.add(RefreshToken(user_id=user.id, token_hash=token_digest(raw_refresh), expires_at=datetime.now(timezone.utc) + timedelta(days=settings.refresh_token_expire_days)))
    db.commit()
    set_refresh_cookie(response, raw_refresh)
    return AccessTokenOut(access_token=create_access_token(user.id, user.role.value), user=user)


@router.post("/guest", response_model=AccessTokenOut)
@limiter.limit("5/minute")
def guest(request: Request, response: Response, db: Session = Depends(get_db)):
    """Open the shared synthetic customer profile for portfolio demonstrations."""
    email = "guest@northstar.demo"
    user = db.scalar(select(User).where(User.email == email))
    if user is None:
        user = User(
            email=email,
            full_name="Northstar Guest",
            password_hash=hash_password(new_refresh_token()),
            role=UserRole.customer,
        )
        db.add(user)
        try:
            db.commit()
            db.refresh(user)
        except IntegrityError:
            db.rollback()
            user = db.scalar(select(User).where(User.email == email))
            if user is None:
                raise HTTPException(status_code=503, detail="Guest session is temporarily unavailable")
    if not user.is_active:
        raise HTTPException(status_code=503, detail="Guest session is temporarily unavailable")
    raw_refresh = new_refresh_token()
    db.add(RefreshToken(user_id=user.id, token_hash=token_digest(raw_refresh), expires_at=datetime.now(timezone.utc) + timedelta(days=settings.refresh_token_expire_days)))
    db.commit()
    set_refresh_cookie(response, raw_refresh)
    return AccessTokenOut(access_token=create_access_token(user.id, user.role.value), user=user)


@router.post("/refresh", response_model=AccessTokenOut)
@limiter.limit("20/minute")
def refresh(request: Request, response: Response, refresh_token: str | None = Cookie(default=None), db: Session = Depends(get_db)):
    if not refresh_token:
        raise HTTPException(status_code=401, detail="Refresh token required")
    now = datetime.now(timezone.utc)
    saved = db.scalar(select(RefreshToken).where(RefreshToken.token_hash == token_digest(refresh_token)).with_for_update())
    if not saved or saved.revoked_at is not None or saved.expires_at.replace(tzinfo=timezone.utc) <= now:
        if saved and saved.revoked_at is None:
            saved.revoked_at = now
            db.commit()
        response.delete_cookie("refresh_token", path="/api/v1/auth")
        raise HTTPException(status_code=401, detail="Refresh token is invalid or expired")
    user = db.get(User, saved.user_id)
    if not user or not user.is_active:
        saved.revoked_at = now
        db.commit()
        raise HTTPException(status_code=401, detail="User is inactive or unavailable")
    saved.revoked_at = now
    raw = new_refresh_token()
    db.add(RefreshToken(user_id=user.id, token_hash=token_digest(raw), expires_at=now + timedelta(days=settings.refresh_token_expire_days)))
    db.commit()
    set_refresh_cookie(response, raw)
    return AccessTokenOut(access_token=create_access_token(user.id, user.role.value), user=user)


@router.post("/logout", status_code=204)
def logout(response: Response, refresh_token: str | None = Cookie(default=None), db: Session = Depends(get_db)):
    if refresh_token:
        saved = db.scalar(select(RefreshToken).where(RefreshToken.token_hash == token_digest(refresh_token)))
        if saved and saved.revoked_at is None:
            saved.revoked_at = datetime.now(timezone.utc)
            db.commit()
    response.delete_cookie("refresh_token", path="/api/v1/auth")


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return user
