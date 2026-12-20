import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { XCircle } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { stocksApi, tradingApi } from "../../api/endpoints";
import { OrderTicket } from "../../components/trading/OrderTicket";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { PriceChange } from "../../components/ui/PriceChange";
import { Skeleton } from "../../components/ui/Skeleton";
import { useAuth } from "../../context/AuthContext";
import { formatDateTime, formatINR, toNumber } from "../../utils/format";

export function TradePage() {
  const [searchParams] = useSearchParams();
  const initialSymbol = (searchParams.get("symbol") || "TCS").toUpperCase();
  const [selectedSymbol, setSelectedSymbol] = useState(initialSymbol);
  const [tab, setTab] = useState<"orders" | "trades">("orders");
  const { user, refreshUser } = useAuth();
  const queryClient = useQueryClient();

  const stocksQuery = useQuery({
    queryKey: ["stocks", "all"],
    queryFn: () => stocksApi.list({ include_benchmark: false }),
  });

  const portfolioQuery = useQuery({
    queryKey: ["portfolio"],
    queryFn: tradingApi.portfolio,
  });

  const ordersQuery = useQuery({
    queryKey: ["orders"],
    queryFn: tradingApi.myOrders,
  });

  const tradesQuery = useQuery({
    queryKey: ["trades"],
    queryFn: tradingApi.myTrades,
  });

  const cancelMutation = useMutation({
    mutationFn: (orderId: number) => tradingApi.cancelOrder(orderId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["orders"] }),
        queryClient.invalidateQueries({ queryKey: ["portfolio"] }),
        queryClient.invalidateQueries({ queryKey: ["events"] }),
        queryClient.invalidateQueries({ queryKey: ["replay"] }),
        refreshUser(),
      ]);
    },
  });

  const stockMap = useMemo(() => {
    const map = new Map<number, string>();
    for (const s of stocksQuery.data ?? []) {
      map.set(s.id, s.symbol);
    }
    return map;
  }, [stocksQuery.data]);

  const orders = ordersQuery.data ?? [];
  const trades = tradesQuery.data ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Trade & Order History</h1>
        <p className="text-sm text-[var(--text-muted)] mt-0.5">
          Place Market or Limit orders and manage waiting locked positions.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4">
          <OrderTicket
            stocks={stocksQuery.data ?? []}
            selectedSymbol={selectedSymbol}
            onSymbolChange={setSelectedSymbol}
            availableCash={toNumber(user?.wallet?.available_cash)}
            holdings={portfolioQuery.data?.holdings ?? []}
          />
        </div>

        <Card className="lg:col-span-8 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[var(--border)] flex items-center justify-between gap-3">
            <div className="inline-flex p-1 rounded-[10px] bg-[var(--surface-subtle)] border border-[var(--border)]">
              <button
                type="button"
                onClick={() => setTab("orders")}
                className={`px-3 py-1 text-xs font-medium rounded-[7px] cursor-pointer transition-colors ${
                  tab === "orders"
                    ? "bg-[var(--surface)] text-[var(--accent)] shadow-xs"
                    : "text-[var(--text-muted)] hover:text-[var(--text)]"
                }`}
              >
                Orders ({orders.length})
              </button>
              <button
                type="button"
                onClick={() => setTab("trades")}
                className={`px-3 py-1 text-xs font-medium rounded-[7px] cursor-pointer transition-colors ${
                  tab === "trades"
                    ? "bg-[var(--surface)] text-[var(--accent)] shadow-xs"
                    : "text-[var(--text-muted)] hover:text-[var(--text)]"
                }`}
              >
                Executed Trades ({trades.length})
              </button>
            </div>
          </div>

          {tab === "orders" ? (
            ordersQuery.isLoading ? (
              <div className="p-5 space-y-3">
                <Skeleton className="h-10" />
                <Skeleton className="h-10" />
              </div>
            ) : orders.length === 0 ? (
              <div className="p-8 text-center text-sm text-[var(--text-muted)]">
                No orders placed yet. Use the ticket on the left to submit your first order.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[var(--surface-subtle)] text-xs text-[var(--text-muted)] border-b border-[var(--border)]">
                    <tr>
                      <th className="px-5 py-3 font-medium">Stock</th>
                      <th className="px-4 py-3 font-medium">Side / Type</th>
                      <th className="px-4 py-3 font-medium text-right">Qty</th>
                      <th className="px-4 py-3 font-medium text-right">Limit / Locked</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-5 py-3 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {orders.map((o) => {
                      const sym = stockMap.get(o.stock_id) || `#${o.stock_id}`;
                      return (
                        <tr key={o.id} className="hover:bg-[var(--surface-subtle)]/50">
                          <td className="px-5 py-3">
                            <Link to={`/app/stocks/${sym}`} className="font-semibold hover:text-[var(--accent)]">
                              {sym}
                            </Link>
                            <div className="text-[11px] text-[var(--text-muted)]">
                              {formatDateTime(o.created_at)}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs">
                            <span
                              className={`font-semibold ${
                                o.side === "BUY" ? "text-[var(--gain)]" : "text-[var(--loss)]"
                              }`}
                            >
                              {o.side}
                            </span>{" "}
                            <span className="text-[var(--text-muted)]">{o.order_type}</span>
                          </td>
                          <td className="px-4 py-3 text-right font-mono-num">{o.quantity}</td>
                          <td className="px-4 py-3 text-right font-mono-num text-xs">
                            <div>{o.limit_price ? formatINR(o.limit_price) : "Market"}</div>
                            {toNumber(o.locked_amount) > 0 && (
                              <div className="text-[var(--text-muted)]">
                                Locked {formatINR(o.locked_amount)}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-medium ${
                                o.status === "FILLED"
                                  ? "bg-[var(--gain-soft)] text-[var(--gain)]"
                                  : o.status === "OPEN"
                                    ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                                    : "bg-[var(--surface-subtle)] text-[var(--text-muted)]"
                              }`}
                            >
                              {o.status}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-right">
                            {o.status === "OPEN" ? (
                              <Button
                                variant="danger"
                                size="sm"
                                loading={cancelMutation.isPending}
                                onClick={() => cancelMutation.mutate(o.id)}
                              >
                                <XCircle size={13} aria-hidden="true" />
                                Cancel
                              </Button>
                            ) : (
                              <span className="text-xs text-[var(--text-muted)]">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )
          ) : tradesQuery.isLoading ? (
            <div className="p-5 space-y-3">
              <Skeleton className="h-10" />
              <Skeleton className="h-10" />
            </div>
          ) : trades.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--text-muted)]">
              No completed trades yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[var(--surface-subtle)] text-xs text-[var(--text-muted)] border-b border-[var(--border)]">
                  <tr>
                    <th className="px-5 py-3 font-medium">Stock</th>
                    <th className="px-4 py-3 font-medium">Side</th>
                    <th className="px-4 py-3 font-medium text-right">Qty @ Price</th>
                    <th className="px-4 py-3 font-medium text-right">Fee</th>
                    <th className="px-4 py-3 font-medium text-right">Net Amount</th>
                    <th className="px-5 py-3 font-medium text-right">Realized P&L</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {trades.map((t) => {
                    const sym = stockMap.get(t.stock_id) || `#${t.stock_id}`;
                    return (
                      <tr key={t.id} className="hover:bg-[var(--surface-subtle)]/50">
                        <td className="px-5 py-3">
                          <Link to={`/app/stocks/${sym}`} className="font-semibold hover:text-[var(--accent)]">
                            {sym}
                          </Link>
                          <div className="text-[11px] text-[var(--text-muted)]">
                            {formatDateTime(t.executed_at)}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs font-semibold">
                          <span className={t.side === "BUY" ? "text-[var(--gain)]" : "text-[var(--loss)]"}>
                            {t.side}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-mono-num text-xs">
                          {t.quantity} @ {formatINR(t.executed_price)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono-num text-xs text-[var(--text-muted)]">
                          {formatINR(t.fee)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono-num font-medium">
                          {formatINR(t.net_amount)}
                        </td>
                        <td className="px-5 py-3 text-right">
                          {t.realized_pnl !== null ? (
                            <PriceChange value={toNumber(t.realized_pnl)} showRupees />
                          ) : (
                            <span className="text-xs text-[var(--text-muted)]">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
