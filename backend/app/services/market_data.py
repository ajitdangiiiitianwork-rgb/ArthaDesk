from datetime import datetime, timezone
from decimal import Decimal

import yfinance as yf
from sqlalchemy.orm import Session

from app import models
from app.services.trading import match_open_limit_orders
from app.cache import cache_delete_prefix, cache_get, cache_set

HISTORY_RANGE_MAP = {
    "1D": ("5d", "15m"),
    "1W": ("5d", "1h"),
    "1M": ("1mo", "1d"),
    "1Y": ("1y", "1d"),
    "ALL": ("max", "1wk"),
}

def refresh_all_stock_prices(db: Session) -> dict:
    stocks = db.query(models.Stock).all()
    updated = []
    failed = []
    now = datetime.now(timezone.utc)

    for stock in stocks:
        try:
            ticker = yf.Ticker(stock.yahoo_symbol)
            hist = ticker.history(period="5d")
            closes = hist["Close"].dropna()

            if closes.empty:
                failed.append(stock.symbol)
                continue

            latest = Decimal(str(round(float(closes.iloc[-1]), 2)))
            prev_close = (
                Decimal(str(round(float(closes.iloc[-2]), 2)))
                if len(closes) >= 2
                else latest
            )

            stock.current_price = latest
            stock.previous_close = prev_close
            stock.last_updated = now

            db.add(models.StockPrice(stock_id=stock.id, price=latest, recorded_at=now))
            updated.append({"symbol": stock.symbol, "price": str(latest)})
        except Exception:
            failed.append(stock.symbol)

    db.commit()
    filled_orders = match_open_limit_orders(db)
    cache_delete_prefix("stocks:")
    return {
        "updated_count": len(updated),
        "failed_symbols": failed,
        "limit_orders_filled": filled_orders,
        "updated": updated,
    }


def get_stock_history(db: Session, stock: models.Stock, range_key: str = "1M") -> list[dict]:
    clean_range = range_key.upper()
    if clean_range not in HISTORY_RANGE_MAP:
        clean_range = "1M"

    cache_key = f"stocks:history:{stock.symbol}:{clean_range}"
    cached = cache_get(cache_key)
    if cached is not None:
        return cached

    period, interval = HISTORY_RANGE_MAP[clean_range]
    points: list[dict] = []
    try:
        hist = yf.Ticker(stock.yahoo_symbol).history(period=period, interval=interval)
        closes = hist["Close"].dropna()
        if clean_range == "1D" and not closes.empty:
            last_day = closes.index[-1].date()
            same_day = closes[closes.index.date == last_day]
            if len(same_day) >= 2:
                closes = same_day

        for idx, val in closes.items():
            ts = idx.to_pydatetime()
            if ts.tzinfo is None:
                ts = ts.replace(tzinfo=timezone.utc)
            points.append({
                "price": str(Decimal(str(round(float(val), 2)))),
                "recorded_at": ts.isoformat(),
            })
    except Exception:
        points = []

    if not points:
        db_points = (
            db.query(models.StockPrice)
            .filter(models.StockPrice.stock_id == stock.id)
            .order_by(models.StockPrice.recorded_at.asc())
            .limit(100)
            .all()
        )
        points = [
            {"price": str(p.price), "recorded_at": p.recorded_at.isoformat()}
            for p in db_points
        ]

    if points:
        cache_set(cache_key, points, ttl_seconds=300)
    return points