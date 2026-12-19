from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
  APP_NAME: str = "ArthaDesk"
  ENVIRONMENT: str = "development"
  DATABASE_URL: str
  NEWS_API_KEY: str = ""
  SECRET_KEY: str
  ACCESS_TOKEN_EXPIRE_MINUTES: int = 240
  REDIS_URL: str = "redis://localhost:6379/0"

  model_config = SettingsConfigDict(
    env_file=".env",
    extra="ignore",
  )


settings = Settings()