from celery import Celery

from app.config import settings

celery_app = Celery(
  "arthadesk",
  broker=settings.REDIS_URL,
  backend=settings.REDIS_URL,
  include=["app.tasks"],
)

celery_app.conf.update(
  timezone="Asia/Kolkata",
  enable_utc=True,
  beat_schedule={
    "refresh-prices-every-60s": {
      "task": "app.tasks.task_refresh_prices",
      "schedule": 60.0,
    },

    "refresh-news-every-15m": {
      "task": "app.tasks.task_refresh_news",
      "schedule": 900.0,
    }
  }
)