from functools import lru_cache
from pathlib import Path

from pydantic import field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=Path(__file__).resolve().parents[3] / ".env", env_file_encoding="utf-8", extra="ignore")

    database_url: str = "sqlite:///./bank_management.db"
    jwt_secret_key: str = "development-only-change-this-secret-before-deploying"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 10
    refresh_token_expire_days: int = 14
    frontend_url: str = "http://localhost:5173"
    cors_origins: list[str] = ["http://localhost:5173"]
    environment: str = "development"

    @field_validator("cors_origins", mode="before")
    @classmethod
    def parse_origins(cls, value):
        if isinstance(value, str):
            return [origin.strip() for origin in value.split(",") if origin.strip()]
        return value

    @model_validator(mode="after")
    def reject_weak_production_secret(self):
        if self.environment == "production" and (len(self.jwt_secret_key) < 32 or self.jwt_secret_key.startswith("development-only")):
            raise ValueError("JWT_SECRET_KEY must contain at least 32 characters in production")
        if self.environment == "production" and self.database_url.startswith("sqlite"):
            raise ValueError("Production DATABASE_URL must use a managed database")
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
