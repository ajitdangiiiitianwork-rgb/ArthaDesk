from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app import models
from app.database import get_db
from app.schemas import StockDetailOut, StockOut
from app.services.market_data import refresh_all_stock_prices
from app.services.news_data import refresh_company_news

router = APIRouter(prefix="/stocks", tags=["Stocks & News"])


@router.get("", response_model=list[StockOut])
def list_stocks(
    sector: str | None = None,
    include_benchmark: bool = True,
    db: Session = Depends(get_db),
):
    query = db.query(models.Stock)

    if sector:
        query = query.filter(models.Stock.sector.ilike(sector.strip()))

    if not include_benchmark:
        query = query.filter(models.Stock.is_benchmark == False)  # noqa: E712

    return query.order_by(models.Stock.is_benchmark.asc(), models.Stock.symbol.asc()).all()

@router.post("/refresh-prices")
def refresh_prices(db: Session = Depends(get_db)):
    return refresh_all_stock_prices(db)

@router.post("/refresh-news")
def refresh_news(symbol: str | None = None, db: Session = Depends(get_db)):
    return refresh_company_news(db, symbol=symbol)

@router.get("/{symbol}", response_model=StockDetailOut)
def get_stock_detail(symbol: str, db: Session = Depends(get_db)):
    clean_symbol = symbol.strip().upper()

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
    recent_prices.reverse()  # Oldest -> newest so charts draw left-to-right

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

    return StockDetailOut(
        stock=stock,
        prices=recent_prices,
        news=recent_news,
    )