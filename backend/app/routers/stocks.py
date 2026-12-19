from fastapi import APIRouter, Depends, HTTPException, status, Response
from sqlalchemy.orm import Session
from celery.result import AsyncResult

from app.celery_app import celery_app
from app.tasks import task_refresh_prices
from app import models
from app.cache import cache_get, cache_set
from app.database import get_db
from app.schemas import StockDetailOut, StockOut
from app.services.market_data import refresh_all_stock_prices
from app.services.news_data import refresh_company_news
from app.metrics import CACHE_EVENTS_TOTAL


router = APIRouter(prefix="/stocks", tags=["Stocks & News"])


@router.get("", response_model=list[StockOut])
def list_stocks(
    response: Response,
    sector: str | None = None,
    include_benchmark: bool = True,
    db: Session = Depends(get_db),
):
    clean_sector = (sector or "all").strip().lower()
    cache_key = f"stocks:list:{clean_sector}:{include_benchmark}"

    cached = cache_get(cache_key)
    if cached is not None:
        CACHE_EVENTS_TOTAL.labels(endpoint="list", result="hit").inc()
        response.headers["X-Cache"] = "HIT"
        return cached

    query = db.query(models.Stock)

    if sector:
        query = query.filter(models.Stock.sector.ilike(sector.strip()))

    if not include_benchmark:
        query = query.filter(models.Stock.is_benchmark == False)  # noqa: E712

    stocks = query.order_by(models.Stock.is_benchmark.asc(), models.Stock.symbol.asc()).all()
    data = [StockOut.model_validate(s).model_dump(mode="json") for s in stocks]

    cache_set(cache_key, data, ttl_seconds=60)
    CACHE_EVENTS_TOTAL.labels(endpoint="list", result="miss").inc()
    response.headers["X-Cache"] = "MISS"
    return data

@router.post("/refresh-prices")
def refresh_prices(db: Session = Depends(get_db)):
    return refresh_all_stock_prices(db)

@router.post("/refresh-news")
def refresh_news(symbol: str | None = None, db: Session = Depends(get_db)):
    return refresh_company_news(db, symbol=symbol)

@router.post("/refresh-prices-async")
def refresh_prices_async():
    task = task_refresh_prices.delay()
    return {"status": "queued", "task_id": task.id}

@router.get("/tasks/{task_id}")
def get_task_status(task_id: str):
    result = AsyncResult(task_id, app=celery_app)
    return {
        "task_id": task_id,
        "state": result.state,
        "result": result.result if result.ready() else None
    }

@router.get("/{symbol}", response_model=StockDetailOut)
def get_stock_detail(symbol: str, response: Response, db: Session = Depends(get_db)):
    clean_symbol = symbol.strip().upper()
    cache_key = f"stocks:detail:{clean_symbol}"

    cached = cache_get(cache_key)
    if cached is not None:
        CACHE_EVENTS_TOTAL.labels(endpoint="list", result="hit").inc()
        response.headers["X-Cache"] = "HIT"
        return cached

    stock = (
        db.query(models.Stock)
        .filter(models.Stock.symbol == clean_symbol)
        .first()
    )
    if not stock:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Stock '{clean_symbol}' not found.",
        )

    recent_prices = (
        db.query(models.StockPrice)
        .filter(models.StockPrice.stock_id == stock.id)
        .order_by(models.StockPrice.recorded_at.desc())
        .limit(50)
        .all()
    )
    recent_prices.reverse()

    recent_news = (
        db.query(models.CompanyNews)
        .filter(models.CompanyNews.stock_id == stock.id)
        .order_by(
            models.CompanyNews.published_at.desc().nullslast(),
            models.CompanyNews.id.desc(),
        )
        .limit(10)
        .all()
    )

    detail = StockDetailOut(
        stock=stock,
        prices=recent_prices,
        news=recent_news,
    ).model_dump(mode="json")

    cache_set(cache_key, detail, ttl_seconds=60)
    CACHE_EVENTS_TOTAL.labels(endpoint="list", result="miss").inc()
    response.headers["X-Cache"] = "MISS"
    return detail