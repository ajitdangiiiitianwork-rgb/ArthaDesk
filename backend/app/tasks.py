from app.celery_app import celery_app
from app.database import SessionLocal
from app.services.market_data import refresh_all_stock_prices
from app.services.news_data import refresh_company_news

@celery_app.task(name="app.tasks.task_refresh_prices")
def task_refresh_prices() -> dict:
  db = SessionLocal()
  try:
    return refresh_all_stock_prices(db)
  finally:
    db.close()


@celery_app.task(name="app.tasks.task_refresh_news")
def task_refresh_news() -> dict:
  db = SessionLocal()
  try:
    return refresh_company_news(db)
  finally:
    db.close()
    