from contextlib import asynccontextmanager

from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session
from prometheus_fastapi_instrumentator import Instrumentator

from app import models # noqa : F401 (Loads User, Wallet, Event onto Base)
from app.config import settings
from app.database import get_db, Base, engine, SessionLocal
from app.routers import users, stocks, orders, auth
from app.seed import seed_stocks

@asynccontextmanager
async def lifespan(app: FastAPI):
  Base.metadata.create_all(bind=engine)
  db = SessionLocal()
  try:
    seed_stocks(db)
  finally:
    db.close()
  yield

app = FastAPI(
  title = f"{settings.APP_NAME} API",
  description = "Event-sourced Indian wealth & paper-trading platform",
  version = "0.1.0",
  lifespan=lifespan,
)

cors_origin = [
  origin.strip()
  for origin in settings.CORS_ORIGIN.split(",")
  if origin.strip()
]
app.add_middleware(
  CORSMiddleware,
  allow_origins=cors_origin,
  allow_credentials=True,
  allow_methods=["*"],
  allow_headers=["*"],
)

Instrumentator().instrument(app).expose(app, tags=["Monitoring"])

app.include_router(users.router)
app.include_router(stocks.router)
app.include_router(orders.router)
app.include_router(auth.router)

@app.get("/health")
def health_check(db: Session = Depends(get_db)):
  try:
    db.execute(text("SELECT 1"))
    return {
      "status" : "ok",
      "service": settings.APP_NAME,
      "environment": settings.ENVIRONMENT,
      'database': "connected",
    }

  except Exception as exc:
    raise HTTPException(
      status_code=503,
      detail=f"Database connection failed : {exc}",
    )

