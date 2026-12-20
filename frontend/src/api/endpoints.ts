import { api } from "./client";
import type {
  CompanyNewsFeedItem,
  HistoryRange,
  LedgerEvent,
  Order,
  OrderSide,
  OrderType,
  Portfolio,
  Stock,
  StockDetail,
  StockPricePoint,
  TokenResponse,
  Trade,
  User,
  Wallet,
  WalletReplay,
} from "../types/api";

export const authApi = {
  register: async (payload: { email: string; full_name: string; password: string }) => {
    const { data } = await api.post<User>("/users", payload);
    return data;
  },
  login: async (email: string, password: string) => {
    const form = new URLSearchParams();
    form.append("username", email);
    form.append("password", password);
    const { data } = await api.post<TokenResponse>("/auth/login", form, {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    });
    return data;
  },
  me: async () => {
    const { data } = await api.get<User>("/auth/me");
    return data;
  },
  forgotPassword: async (email: string) => {
    const { data } = await api.post<{ message: string; dev_reset_token: string | null }>(
      "/auth/forgot-password",
      { email }
    );
    return data;
  },
  resetPassword: async (token: string, new_password: string) => {
    const { data } = await api.post<{ message: string }>("/auth/reset-password", {
      token,
      new_password,
    });
    return data;
  },
};

export const stocksApi = {
  list: async (params?: { sector?: string; include_benchmark?: boolean }) => {
    const { data } = await api.get<Stock[]>("/stocks", { params });
    return data;
  },
  detail: async (symbol: string) => {
    const { data } = await api.get<StockDetail>(`/stocks/${symbol}`);
    return data;
  },
  history: async (symbol: string, range: HistoryRange = "1M") => {
    const { data } = await api.get<StockPricePoint[]>(`/stocks/${symbol}/history`, {
      params: { range },
    });
    return data;
  },
  newsFeed: async (symbol?: string) => {
    const { data } = await api.get<CompanyNewsFeedItem[]>("/stocks/news/feed", {
      params: symbol ? { symbol } : undefined,
    });
    return data;
  },
  refreshPrices: async () => {
    const { data } = await api.post<{ updated_count: number; limit_orders_filled: number[] }>(
      "/stocks/refresh-prices"
    );
    return data;
  },
  refreshNews: async (symbol?: string) => {
    const { data } = await api.post<{ stocks_checked: number; new_articles_saved: number }>(
      "/stocks/refresh-news",
      null,
      { params: symbol ? { symbol } : undefined }
    );
    return data;
  },
};

export const tradingApi = {
  portfolio: async () => {
    const { data } = await api.get<Portfolio>("/users/me/portfolio");
    return data;
  },
  deposit: async (amount: string) => {
    const { data } = await api.post<Wallet>("/users/me/deposit", { amount });
    return data;
  },
  resetSandbox: async () => {
    const { data } = await api.post<Wallet>("/users/me/reset");
    return data;
  },
  replayWallet: async () => {
    const { data } = await api.get<WalletReplay>("/users/me/wallet/replay");
    return data;
  },
  events: async () => {
    const { data } = await api.get<LedgerEvent[]>("/users/me/events");
    return data;
  },
  placeOrder: async (payload: {
    symbol: string;
    side: OrderSide;
    order_type: OrderType;
    quantity: number;
    limit_price?: string;
  }) => {
    const { data } = await api.post<Order>("/orders", payload);
    return data;
  },
  cancelOrder: async (orderId: number) => {
    const { data } = await api.post<Order>(`/orders/${orderId}/cancel`);
    return data;
  },
  myOrders: async () => {
    const { data } = await api.get<Order[]>("/orders/user/me");
    return data;
  },
  myTrades: async () => {
    const { data } = await api.get<Trade[]>("/orders/trades/me");
    return data;
  },
};
