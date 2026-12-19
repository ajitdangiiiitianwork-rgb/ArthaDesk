from datetime import datetime, timezone
from decimal import Decimal

import yfinance as yf
from sqlalchemy.orm import Session

from app import models
from app.services.trading import match_open_limit_orders
from app.cache import cache_delete_prefix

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