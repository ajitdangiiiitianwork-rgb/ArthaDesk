import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { useMemo, useState } from "react";
import { getApiErrorMessage } from "../../api/client";
import { tradingApi } from "../../api/endpoints";
import { useAuth } from "../../context/AuthContext";
import type { HoldingItem, OrderSide, OrderType, Stock } from "../../types/api";
import { formatINR, toNumber } from "../../utils/format";
import { Card } from "../ui/Card";
import { HoldToConfirmButton } from "../ui/HoldToConfirmButton";
import { InfoTooltip } from "../ui/InfoTooltip";

interface OrderTicketProps {
  stocks: Stock[];
  selectedSymbol?: string;
  onSymbolChange?: (symbol: string) => void;
  availableCash: number;
  holdings?: HoldingItem[];
}

export function OrderTicket({
  stocks,
  selectedSymbol,
  onSymbolChange,
  availableCash,
  holdings = [],
}: OrderTicketProps) {
  const tradableStocks = useMemo(() => stocks.filter((s) => !s.is_benchmark), [stocks]);
  const activeSymbol = selectedSymbol || tradableStocks[0]?.symbol || "TCS";
  const activeStock = tradableStocks.find((s) => s.symbol === activeSymbol) || tradableStocks[0];

  const [side, setSide] = useState<OrderSide>("BUY");
  const [orderType, setOrderType] = useState<OrderType>("MARKET");
  const [quantityText, setQuantityText] = useState("1");
  const [limitPriceText, setLimitPriceText] = useState("");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const queryClient = useQueryClient();
  const { refreshUser } = useAuth();

  const quantity = Math.max(0, Math.floor(Number(quantityText) || 0));
  const marketPrice = toNumber(activeStock?.current_price);
  const limitPrice = toNumber(limitPriceText);
  const effectivePrice = orderType === "LIMIT" ? limitPrice : marketPrice;

  const gross = effectivePrice * quantity;
  const fee = gross > 0 ? Math.max(Math.round(gross * 0.0005 * 100) / 100, 1) : 0;
  const totalBuyCost = gross + fee;
  const netSellProceeds = Math.max(gross - fee, 0);

  const currentHolding = holdings.find((h) => h.symbol === activeSymbol);
  const ownedAvailableQty = currentHolding?.available_qty ?? 0;

  let validationError = "";
  if (!activeStock) validationError = "Select a tradable stock.";
  else if (marketPrice <= 0) validationError = "Refresh NSE prices first before trading.";
  else if (quantity <= 0) validationError = "Enter at least 1 share.";
  else if (orderType === "LIMIT" && limitPrice <= 0) validationError = "Enter a valid limit price above ₹0.";
  else if (side === "BUY" && totalBuyCost > availableCash) {
    validationError = `Insufficient sandbox cash. Need ${formatINR(totalBuyCost)}.`;
  } else if (side === "SELL" && quantity > ownedAvailableQty) {
    validationError = `You hold ${ownedAvailableQty} available share(s) of ${activeSymbol}.`;
  }

  const mutation = useMutation({
    mutationFn: () =>
      tradingApi.placeOrder({
        symbol: activeSymbol,
        side,
        order_type: orderType,
        quantity,
        limit_price: orderType === "LIMIT" ? limitPrice.toFixed(2) : undefined,
      }),
    onSuccess: async (order) => {
      setFeedback({
        type: "success",
        text:
          order.status === "FILLED"
            ? `${order.side} ${order.quantity} ${activeSymbol} filled immediately.`
            : `Limit ${order.side} #${order.id} placed (OPEN) — cash/shares safely locked.`,
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["portfolio"] }),
        queryClient.invalidateQueries({ queryKey: ["orders"] }),
        queryClient.invalidateQueries({ queryKey: ["trades"] }),
        queryClient.invalidateQueries({ queryKey: ["events"] }),
        queryClient.invalidateQueries({ queryKey: ["replay"] }),
        refreshUser(),
      ]);
    },
    onError: (err) => {
      setFeedback({ type: "error", text: getApiErrorMessage(err) });
    },
  });

  return (
    <Card className="p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold">Order Ticket</h2>
          <p className="text-xs text-[var(--text-muted)]">Sandbox · Zero real money risk</p>
        </div>
        <span className="text-xs font-mono-num px-2 py-1 rounded-[8px] bg-[var(--surface-subtle)] border border-[var(--border)]">
          NSE
        </span>
      </div>

      {onSymbolChange && (
        <div>
          <label htmlFor="ticket-symbol" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
            Company
          </label>
          <select
            id="ticket-symbol"
            value={activeSymbol}
            onChange={(e) => {
              onSymbolChange(e.target.value);
              setFeedback(null);
            }}
            className="w-full h-10 px-3 rounded-[10px] border border-[var(--border)] bg-[var(--bg)] text-sm font-medium text-[var(--text)]"
          >
            {tradableStocks.map((s) => (
              <option key={s.symbol} value={s.symbol}>
                {s.symbol} — {formatINR(s.current_price)}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* BUY / SELL Toggle */}
      <div className="grid grid-cols-2 gap-1 p-1 rounded-[10px] bg-[var(--surface-subtle)] border border-[var(--border)]">
        {(["BUY", "SELL"] as OrderSide[]).map((s) => {
          const active = side === s;
          const activeTone =
            s === "BUY"
              ? "bg-[var(--surface)] text-[var(--gain)] shadow-xs"
              : "bg-[var(--surface)] text-[var(--loss)] shadow-xs";
          return (
            <button
              key={s}
              type="button"
              onClick={() => {
                setSide(s);
                setFeedback(null);
              }}
              className={`h-8 text-xs font-semibold rounded-[8px] transition-colors cursor-pointer ${
                active ? activeTone : "text-[var(--text-muted)] hover:text-[var(--text)]"
              }`}
            >
              {s}
            </button>
          );
        })}
      </div>

      {/* MARKET / LIMIT Toggle */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1.5">
            Order Type
            <InfoTooltip text="Market orders execute right now at live price. Limit orders wait until the price reaches your target, locking cash or shares meanwhile." />
          </span>
          <span className="font-mono-num">LTP: {formatINR(marketPrice)}</span>
        </div>

        <div className="grid grid-cols-2 gap-1 p-1 rounded-[10px] bg-[var(--surface-subtle)] border border-[var(--border)]">
          {(["MARKET", "LIMIT"] as OrderType[]).map((t) => {
            const active = orderType === t;
            return (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setOrderType(t);
                  if (t === "LIMIT" && !limitPriceText && marketPrice > 0) {
                    setLimitPriceText(marketPrice.toFixed(2));
                  }
                  setFeedback(null);
                }}
                className={`h-8 text-xs font-medium rounded-[8px] transition-colors cursor-pointer ${
                  active
                    ? "bg-[var(--surface)] text-[var(--accent)] shadow-xs"
                    : "text-[var(--text-muted)] hover:text-[var(--text)]"
                }`}
              >
                {t === "MARKET" ? "Market (Instant)" : "Limit (Target)"}
              </button>
            );
          })}
        </div>
      </div>

      {/* Quantity */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <label htmlFor="order-qty" className="text-xs font-medium text-[var(--text-muted)]">
            Quantity (Shares)
          </label>
          <div className="flex items-center gap-1">
            {[1, 5, 10].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setQuantityText(String(preset))}
                className="px-2 py-0.5 text-[11px] font-mono-num rounded bg-[var(--surface-subtle)] hover:bg-[var(--border)] transition-colors cursor-pointer"
              >
                {preset}
              </button>
            ))}
          </div>
        </div>
        <input
          id="order-qty"
          type="number"
          min={1}
          max={100000}
          value={quantityText}
          onChange={(e) => {
            setQuantityText(e.target.value);
            setFeedback(null);
          }}
          className="w-full h-10 px-3 rounded-[10px] border border-[var(--border)] bg-[var(--bg)] text-sm font-mono-num text-[var(--text)]"
        />
      </div>

      {/* Limit Price */}
      {orderType === "LIMIT" && (
        <div>
          <label htmlFor="limit-price" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
            Target Limit Price (₹)
          </label>
          <input
            id="limit-price"
            type="number"
            step="0.05"
            min="0.05"
            value={limitPriceText}
            onChange={(e) => {
              setLimitPriceText(e.target.value);
              setFeedback(null);
            }}
            className="w-full h-10 px-3 rounded-[10px] border border-[var(--border)] bg-[var(--bg)] text-sm font-mono-num text-[var(--text)]"
          />
        </div>
      )}

      {/* Breakdown */}
      <div className="rounded-[10px] bg-[var(--surface-subtle)] border border-[var(--border)] p-3.5 space-y-2 text-xs">
        <div className="flex justify-between">
          <span className="text-[var(--text-muted)]">Estimated value</span>
          <span className="font-mono-num font-medium">{formatINR(gross)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[var(--text-muted)] inline-flex items-center gap-1">
            Brokerage (0.05%, min ₹1)
            <InfoTooltip text="Simulated discount brokerage fee deducted into your immutable Event Store receipt." />
          </span>
          <span className="font-mono-num">{formatINR(fee)}</span>
        </div>
        <div className="pt-2 border-t border-[var(--border)] flex justify-between font-medium">
          <span>{side === "BUY" ? "Total cash required" : "Estimated credit"}</span>
          <span className="font-mono-num text-[var(--text)]">
            {formatINR(side === "BUY" ? totalBuyCost : netSellProceeds)}
          </span>
        </div>
        <div className="flex justify-between text-[var(--text-muted)]">
          <span>{side === "BUY" ? "Remaining buying power" : "Available shares after"}</span>
          <span className="font-mono-num">
            {side === "BUY"
              ? formatINR(Math.max(availableCash - totalBuyCost, 0))
              : `${Math.max(ownedAvailableQty - quantity, 0)} sh`}
          </span>
        </div>
      </div>

      {/* Plain-language summary */}
      {!validationError && activeStock && (
        <p className="text-xs leading-relaxed text-[var(--text-muted)]">
          {side === "BUY" ? "Buy" : "Sell"} <strong>{quantity}</strong> share
          {quantity > 1 ? "s" : ""} of <strong>{activeSymbol}</strong>{" "}
          {orderType === "MARKET"
            ? `immediately at ${formatINR(marketPrice)}`
            : `when price reaches ${formatINR(limitPrice)}`}
          .
        </p>
      )}

      {validationError && (
        <div className="flex items-start gap-2 text-xs text-[var(--loss)] bg-[var(--loss-soft)] rounded-[10px] px-3 py-2">
          <AlertCircle size={14} className="shrink-0 mt-0.5" aria-hidden="true" />
          <span>{validationError}</span>
        </div>
      )}

      {feedback && (
        <div
          className={`flex items-start gap-2 text-xs rounded-[10px] px-3 py-2 ${
            feedback.type === "success"
              ? "text-[var(--gain)] bg-[var(--gain-soft)]"
              : "text-[var(--loss)] bg-[var(--loss-soft)]"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 size={14} className="shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <AlertCircle size={14} className="shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <HoldToConfirmButton
        tone={side === "BUY" ? "buy" : "sell"}
        disabled={Boolean(validationError)}
        loading={mutation.isPending}
        label={`${side === "BUY" ? "Buy" : "Sell"} ${quantity || 0} ${activeSymbol}`}
        onConfirm={() => mutation.mutate()}
      />
    </Card>
  );
}
