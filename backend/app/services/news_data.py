from datetime import datetime
from urllib.parse import quote_plus

import httpx
import yfinance as yf
from sqlalchemy.orm import Session

from app import models
from app.config import settings
from app.cache import cache_delete_prefix


def _parse_iso_datetime(value: str | None) -> datetime | None:
    if not value:
        return None
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return None


def _fetch_from_newsapi(company_name: str) -> list[dict]:
    if not settings.NEWS_API_KEY:
        return []

    query = quote_plus(f'"{company_name}" OR "{company_name} stock"')
    url = (
        f"https://newsapi.org/v2/everything"
        f"?q={query}&language=en&sortBy=publishedAt&pageSize=5&apiKey={settings.NEWS_API_KEY}"
    )
    response = httpx.get(url, timeout=10.0)
    if response.status_code != 200:
        return []

    articles = []
    for item in response.json().get("articles", []):
        if not item.get("url") or not item.get("title"):
            continue
        articles.append(
            {
                "title": item["title"][:500],
                "summary": item.get("description"),
                "image_url": item.get("urlToImage"),
                "article_url": item["url"],
                "source_name": (item.get("source") or {}).get("name"),
                "published_at": _parse_iso_datetime(item.get("publishedAt")),
            }
        )
    return articles


def _fetch_from_yfinance(yahoo_symbol: str) -> list[dict]:
    raw_news = yf.Ticker(yahoo_symbol).news or []
    articles = []

    for item in raw_news[:5]:
        content = item.get("content") or item
        title = content.get("title")
        article_url = (
            (content.get("canonicalUrl") or {}).get("url")
            or (content.get("clickThroughUrl") or {}).get("url")
            or item.get("link")
        )
        if not title or not article_url:
            continue

        resolutions = (content.get("thumbnail") or {}).get("resolutions") or []
        image_url = resolutions[0].get("url") if resolutions else None

        articles.append(
            {
                "title": title[:500],
                "summary": content.get("summary"),
                "image_url": image_url,
                "article_url": article_url,
                "source_name": (content.get("provider") or {}).get("displayName"),
                "published_at": _parse_iso_datetime(content.get("pubDate")),
            }
        )
    return articles


def refresh_company_news(db: Session, symbol: str | None = None) -> dict:
    query = db.query(models.Stock)
    if symbol:
        query = query.filter(models.Stock.symbol == symbol.strip().upper())

    stocks = query.all()
    saved_count = 0

    for stock in stocks:
        try:
            articles = _fetch_from_newsapi(stock.company_name)
            if not articles:
                articles = _fetch_from_yfinance(stock.yahoo_symbol)

            existing_urls = {
                row[0]
                for row in db.query(models.CompanyNews.article_url)
                .filter(models.CompanyNews.stock_id == stock.id)
                .all()
            }

            for art in articles:
                if art["article_url"] in existing_urls:
                    continue
                db.add(models.CompanyNews(stock_id=stock.id, **art))
                existing_urls.add(art["article_url"])
                saved_count += 1
        except Exception:
            continue

    db.commit()
    cache_delete_prefix("stocks:detail:")
    return {
        "stocks_checked": len(stocks),
        "new_articles_saved": saved_count,
    }