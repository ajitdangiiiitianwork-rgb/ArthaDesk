from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy import(
  Boolean,
  CheckConstraint,
  Column,
  DateTime,
  ForeignKey,
  Integer,
  Numeric,
  String,
  Text,
  UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship

from app.database import Base


def utc_now():
  return datetime.now(timezone.utc)

class User(Base):
  __tablename__ = "users"

  id = Column(Integer, primary_key=True, index=True)
  email = Column(String(255), unique=True, nullable=False, index=True)
  full_name = Column(String(150), nullable=False)
  hashed_password = Column(String(255), nullable=False)
  created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

  wallet = relationship("Wallet", back_populates="user", uselist=False)


class Wallet(Base):
  __tablename__ = "wallets"

  id = Column(Integer, primary_key=True, index=True)

  user_id = Column(
    Integer,
    ForeignKey("users.id", ondelete="CASCADE"),
    unique=True,
    nullable=False,
  )

  available_cash = Column(
    Numeric(18, 2),
    default=Decimal("0.00"),
    nullable=False,
  )

  locked_cash = Column(
    Numeric(18, 2),
    default=Decimal("0.00"),
    nullable=False,
  )

  updated_at = Column(
    DateTime(timezone=True),
    default=utc_now,
    onupdate=utc_now,
    nullable=False,
  )

  user = relationship("User", back_populates="wallet")

  __table_args__ =  (
    CheckConstraint("available_cash >= 0", name="ck_wallet_available_non_negative"),
    CheckConstraint("locked_cash >= 0", name="ck_wallet_locked_non_negative"),
  )

class Event(Base):
  __tablename__ = "events"

  id = Column(Integer, primary_key=True, index=True)
  user_id = Column(
    Integer,
    ForeignKey("users.id", ondelete="CASCADE"),
    nullable=False,
    index=True,
  )

  aggregate_type = Column(String(50), nullable=False, index=True)
  aggregate_id  = Column(String(100), nullable=False, index=True)
  event_type = Column(String(100), nullable=False, index=True)
  payload = Column(JSONB, nullable=False)
  created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

class Stock(Base):
    __tablename__ = "stocks"

    id = Column(Integer, primary_key=True, index=True)
    symbol = Column(String(20), unique=True, nullable=False, index=True)
    yahoo_symbol = Column(String(30), unique=True, nullable=False)
    company_name = Column(String(200), nullable=False)
    sector = Column(String(100), nullable=False)
    current_price = Column(Numeric(18, 2), default=Decimal("0.00"), nullable=False)
    previous_close = Column(Numeric(18, 2), default=Decimal("0.00"), nullable=False)
    is_benchmark = Column(Boolean, default=False, nullable=False)
    last_updated = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    prices = relationship("StockPrice", back_populates="stock", cascade="all, delete-orphan")
    news = relationship("CompanyNews", back_populates="stock", cascade="all, delete-orphan")


class StockPrice(Base):
    __tablename__ = "stock_prices"

    id = Column(Integer, primary_key=True, index=True)
    stock_id = Column(
        Integer,
        ForeignKey("stocks.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    price = Column(Numeric(18, 2), nullable=False)
    recorded_at = Column(DateTime(timezone=True), default=utc_now, nullable=False, index=True)

    stock = relationship("Stock", back_populates="prices")


class CompanyNews(Base):
    __tablename__ = "company_news"

    id = Column(Integer, primary_key=True, index=True)
    stock_id = Column(
        Integer,
        ForeignKey("stocks.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    title = Column(String(500), nullable=False)
    summary = Column(Text, nullable=True)
    image_url = Column(Text, nullable=True)
    article_url = Column(Text, nullable=False)
    source_name = Column(String(150), nullable=True)
    published_at = Column(DateTime(timezone=True), nullable=True)
    fetched_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    stock = relationship("Stock", back_populates="news")

    __table_args__ = (
        UniqueConstraint("stock_id", "article_url", name="uq_stock_article_url"),
    )

class Holding(Base):
  __tablename__ = "holdings"

  id = Column(Integer, primary_key=True, index=True)
  user_id = Column(
    Integer,
    ForeignKey("users.id", ondelete="CASCADE"),
    nullable=False,
    index=True,
  )
  stock_id = Column(
    Integer,
    ForeignKey("stocks.id", ondelete="CASCADE"),
    nullable=False,
    index=True,
  )

  available_qty = Column(Integer, default=0, nullable=False)
  locked_qty = Column(Integer, default=0, nullable=False)
  avg_buy_price  = Column(Numeric(18, 2), default=Decimal("0.00"), nullable=False)
  updated_at = Column(
    DateTime(timezone=True),
    default=utc_now,
    onupdate=utc_now,
    nullable=False,
  )

  user = relationship("User")
  stock = relationship("Stock")

  __table_args__ = (
    UniqueConstraint("user_id", "stock_id", name="uq_holding_user_stock"),
    CheckConstraint("available_qty >= 0", name="ck_holding_available_non_negative"),
    CheckConstraint("locked_qty >= 0", name="ck_holding_locked_non_negative")
  )

class Order(Base):
  __tablename__ = "orders"

  id = Column(Integer, primary_key=True, index=True)
  user_id = Column(
    Integer,
    ForeignKey("users.id", ondelete="CASCADE"),
    nullable=False,
    index=True,  
  )
  stock_id = Column(
    Integer,
    ForeignKey("stocks.id", ondelete="CASCADE"),
    nullable=False,
    index=True,
  )
  side = Column(String(10), nullable=False)
  order_type = Column(String(10), nullable=False)
  quantity = Column(Integer, nullable=False)
  limit_price = Column(Numeric(18, 2), nullable=True)
  locked_amount = Column(Numeric(18, 2), default=Decimal("0.00"), nullable=False)
  status = Column(String(20), nullable=False, index=True)
  created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
  filled_at = Column(DateTime(timezone=True), nullable=True)

  user = relationship("User")
  stock = relationship("Stock")

  __table_args__ = (
    CheckConstraint("quantity > 0", name="ck_order_quantity_positive"),
    CheckConstraint("locked_amount >= 0", name="ck_order_locked_non_negative"),
  )

class Trade(Base):
  __tablename__ = "trades"

  id = Column(Integer, primary_key=True, index=True)
  order_id = Column(
    Integer,
    ForeignKey("orders.id", ondelete="CASCADE"),
    nullable=False,
    index=True
  )
  user_id = Column(
    Integer,
    ForeignKey("users.id", ondelete="CASCADE"),
    nullable=False,
    index=True,
  )
  stock_id = Column(
    Integer,
    ForeignKey("stocks.id", ondelete="CASCADE"),
    nullable=False,
    index=True,
  )

  side = Column(String(10), nullable=False)
  quantity = Column(Integer, nullable=False)
  executed_price = Column(Numeric(18, 2), nullable=False)
  gross_amount = Column(Numeric(18, 2), nullable=False)
  fee = Column(Numeric(18, 2), nullable=False)
  net_amount = Column(Numeric(18, 2), nullable=False)
  realized_pnl = Column(Numeric(18, 2), nullable=True)
  executed_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

  order = relationship("Order")
  user = relationship("User")
  stock = relationship("Stock")


class PasswordResetToken(Base):
  __tablename__ = "password_reset_tokens"

  id = Column(Integer, primary_key=True, index=True)
  user_id = Column(
    Integer,
    ForeignKey("users.id", ondelete="CASCADE"),
    nullable=False,
    index=True,
  )
  token = Column(String(128), unique=True, nullable=False, index=True)
  expires_at = Column(DateTime(timezone=True), nullable=False)
  used = Column(Boolean, default=False, nullable=False)
  created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

  user = relationship("User")