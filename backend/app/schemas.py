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

class DepositRequest(BaseModel):
  amount: Decimal = Field(gt=0, max_digits=18, decimal_places=2)

class WalletReplayOut(BaseModel):
  user_id: int
  events_replayed: int
  replayed_available_cash: int
  projected_available_cash: int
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

