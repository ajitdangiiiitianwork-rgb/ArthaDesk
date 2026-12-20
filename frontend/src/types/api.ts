export interface Wallet {
  available_cash: string;
  locked_cash: string;
}

export interface User {
  id: number;
  email: string;
  full_name: string;
  created_at: string;
  wallet: Wallet;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
}

export interface Stock {
  id: number;
  symbol: string;
  company_name: string;
  sector: string;
  current_price: string;
  previous_close: string;
  is_benchmark: boolean;
  last_updated: string;
}

export interface StockPricePoint {
  price: string;
  recorded_at: string;
}

export interface CompanyNewsItem {
  id: number;
  title: string;
  summary: string | null;
  image_url: string | null;
  article_url: string;
  source_name: string | null;
  published_at: string | null;
}

export interface CompanyNewsFeedItem extends CompanyNewsItem {
  symbol: string;
  company_name: string;
}

export interface StockDetail {
  stock: Stock;
  prices: StockPricePoint[];
  news: CompanyNewsItem[];
}

export type HistoryRange = "1D" | "1W" | "1M" | "1Y" | "ALL";
export type OrderSide = "BUY" | "SELL";
export type OrderType = "MARKET" | "LIMIT";
export type OrderStatus = "OPEN" | "FILLED" | "CANCELLED";

export interface Order {
  id: number;
  user_id: number;
  stock_id: number;
  side: OrderSide;
  order_type: OrderType;
  quantity: number;
  limit_price: string | null;
  locked_amount: string;
  status: OrderStatus;
  created_at: string;
  filled_at: string | null;
}

export interface Trade {
  id: number;
  order_id: number;
  user_id: number;
  stock_id: number;
  side: OrderSide;
  quantity: number;
  executed_price: string;
  gross_amount: string;
  fee: string;
  net_amount: string;
  realized_pnl: string | null;
  executed_at: string;
}

export interface HoldingItem {
  symbol: string;
  company_name: string;
  sector: string;
  available_qty: number;
  locked_qty: number;
  total_qty: number;
  avg_buy_price: string;
  current_price: string;
  invested_value: string;
  current_value: string;
  unrealized_pnl: string;
  unrealized_pnl_pct: string;
  weight_pct: string;
}

export interface Portfolio {
  user_id: number;
  available_cash: string;
  locked_cash: string;
  total_cash: string;
  total_invested: string;
  total_holdings_value: string;
  total_net_worth: string;
  unrealized_pnl: string;
  realized_pnl: string;
  total_pnl: string;
  win_rate_pct: string;
  total_sell_trades: number;
  best_holding: string | null;
  worst_holding: string | null;
  nifty50_day_change_pct: string | null;
  risk_alerts: string[];
  holdings: HoldingItem[];
}

export interface WalletReplay {
  user_id: number;
  events_replayed: number;
  replayed_available_cash: string;
  projected_available_cash: string;
  replayed_locked_cash: string;
  projected_locked_cash: string;
  in_sync: boolean;
}

export interface LedgerEvent {
  id: number;
  aggregate_type: string;
  aggregate_id: string;
  event_type: string;
  payload: Record<string, unknown>;
  created_at: string;
}
