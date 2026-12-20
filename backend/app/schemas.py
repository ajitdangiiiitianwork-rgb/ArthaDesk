from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field
from app.constants import OrderSide, OrderType

class UserCreate(BaseModel):
  email: str = Field(min_length=5, max_length=255)
  full_name: str = Field(min_length=2, max_length=150)
  password: str = Field(min_length=6, max_length=100)


class WalletOut(BaseModel):
  available_cash: Decimal
  locked_cash: Decimal

  model_config = ConfigDict(from_attributes=True)

class UserOut(BaseModel):
  id: int
  email: str
  full_name: str
  created_at: datetime
  wallet: WalletOut

  model_config = ConfigDict(from_attributes=True)

class TokenOut(BaseModel):
  access_token: str
  token_type: str = "bearer"

class DepositRequest(BaseModel):
  amount: Decimal = Field(gt=0, max_digits=18, decimal_places=2)

class WalletReplayOut(BaseModel):
  user_id: int
  events_replayed: int
  replayed_available_cash: Decimal
  projected_available_cash: Decimal
  replayed_locked_cash: Decimal
  projected_locked_cash: Decimal
  in_sync: bool

class StockOut(BaseModel):
  id: int
  symbol: str
  company_name: str
  sector: str
  current_price: Decimal
  previous_close: Decimal
  is_benchmark: bool
  last_updated: datetime

  model_config = ConfigDict(from_attributes=True)


class StockPriceOut(BaseModel):
  price: Decimal
  recorded_at: datetime

  model_config = ConfigDict(from_attributes=True)


class CompanyNewsOut(BaseModel):
  id: int
  title: str
  summary: str | None
  image_url: str | None
  article_url: str
  source_name: str | None
  published_at: datetime | None

  model_config = ConfigDict(from_attributes=True)


class StockDetailOut(BaseModel):
  stock: StockOut
  prices: list[StockPriceOut]
  news: list[CompanyNewsOut]

class OrderCreate(BaseModel):
  symbol: str = Field(min_length=1, max_length=20)
  side: OrderSide
  order_type: OrderType = OrderType.MARKET
  quantity: int = Field(gt=0, le=100_000)
  limit_price: Decimal | None = Field(default=None, gt=0, max_digits=18, decimal_places=2)

class OrderOut(BaseModel):
  id: int
  user_id: int
  stock_id: int
  side: str
  order_type: str
  quantity: int
  limit_price: Decimal | None
  locked_amount: Decimal
  status: str
  created_at: datetime
  filled_at: datetime | None

  model_config = ConfigDict(from_attributes=True)

class TradeOut(BaseModel):
  id: int
  order_id: int
  user_id: int
  stock_id: int
  side: str
  quantity: int
  executed_price: Decimal
  gross_amount: Decimal
  fee: Decimal
  net_amount: Decimal
  realized_pnl: Decimal | None
  executed_at: datetime

  model_config = ConfigDict(from_attributes=True)

class HoldingItemOut(BaseModel):
  symbol: str
  company_name: str
  sector: str
  available_qty: int
  locked_qty: int
  total_qty: int
  avg_buy_price: Decimal
  current_price: Decimal
  invested_value: Decimal
  current_value: Decimal
  unrealized_pnl: Decimal
  unrealized_pnl_pct: Decimal
  weight_pct: Decimal


class PortfolioOut(BaseModel):
  user_id: int
  available_cash: Decimal
  locked_cash: Decimal
  total_cash: Decimal
  total_invested: Decimal
  total_holdings_value: Decimal
  total_net_worth: Decimal
  unrealized_pnl: Decimal
  realized_pnl: Decimal
  total_pnl: Decimal
  win_rate_pct: Decimal
  total_sell_trades: int
  best_holding: str | None
  worst_holding: str | None
  nifty50_day_change_pct: Decimal | None
  risk_alerts: list[str]
  holdings: list[HoldingItemOut]


class EventOut(BaseModel):
  id: int
  aggregate_type: str
  aggregate_id: str
  event_type: str
  payload: dict
  created_at: datetime

  model_config = ConfigDict(from_attributes=True)


class StockHistoryPointOut(BaseModel):
  price: Decimal
  recorded_at: datetime


class CompanyNewsFeedItemOut(BaseModel):
  id: int
  symbol: str
  company_name: str
  title: str
  summary: str | None
  image_url: str | None
  article_url: str
  source_name: str | None
  published_at: datetime | None


class ForgotPasswordRequest(BaseModel):
  email: str = Field(min_length=5, max_length=255)


class ForgotPasswordOut(BaseModel):
  message: str
  dev_reset_token: str | None = None


class ResetPasswordRequest(BaseModel):
  token: str = Field(min_length=8, max_length=128)
  new_password: str = Field(min_length=6, max_length=100)