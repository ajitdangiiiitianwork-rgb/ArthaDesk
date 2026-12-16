from sqlalchemy.orm import Session

from app import models

INITIAL_STOCKS = [
    {"symbol": "RELIANCE", "yahoo_symbol": "RELIANCE.NS", "company_name": "Reliance Industries Ltd", "sector": "Energy"},
    {"symbol": "TCS", "yahoo_symbol": "TCS.NS", "company_name": "Tata Consultancy Services Ltd", "sector": "IT"},
    {"symbol": "HDFCBANK", "yahoo_symbol": "HDFCBANK.NS", "company_name": "HDFC Bank Ltd", "sector": "Banking"},
    {"symbol": "INFY", "yahoo_symbol": "INFY.NS", "company_name": "Infosys Ltd", "sector": "IT"},
    {"symbol": "ICICIBANK", "yahoo_symbol": "ICICIBANK.NS", "company_name": "ICICI Bank Ltd", "sector": "Banking"},
    {"symbol": "ITC", "yahoo_symbol": "ITC.NS", "company_name": "ITC Ltd", "sector": "FMCG"},
    {"symbol": "SBIN", "yahoo_symbol": "SBIN.NS", "company_name": "State Bank of India", "sector": "Banking"},
    {"symbol": "WIPRO", "yahoo_symbol": "WIPRO.NS", "company_name": "Wipro Ltd", "sector": "IT"},
    {"symbol": "BHARTIARTL", "yahoo_symbol": "BHARTIARTL.NS", "company_name": "Bharti Airtel Ltd", "sector": "Telecom"},
    {"symbol": "LT", "yahoo_symbol": "LT.NS", "company_name": "Larsen & Toubro Ltd", "sector": "Infrastructure"},
    {"symbol": "NIFTY50", "yahoo_symbol": "^NSEI", "company_name": "NIFTY 50 Index", "sector": "Benchmark", "is_benchmark": True},
]


def seed_stocks(db: Session) -> None:
    existing_symbols = {
        row[0] for row in db.query(models.Stock.symbol).all()
    }
    added = False
    for item in INITIAL_STOCKS:
        if item["symbol"] not in existing_symbols:
            db.add(models.Stock(**item))
            added = True
    if added:
      db.commit()