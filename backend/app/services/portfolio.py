from decimal import Decimal, ROUND_HALF_UP

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app import models
from app.constants import OrderSide
from app.schemas import HoldingItemOut, PortfolioOut



def _pct(part: Decimal, whole: Decimal) -> Decimal:
  if whole == Decimal("0.00"):
    return Decimal("0.00")
  return ((part / whole) * Decimal("100")).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def build_user_portfolio(db: Session, user_id: int) -> PortfolioOut:
  wallet = db.query(models.Wallet).filter(models.Wallet.user_id==user_id).first()
  if not wallet:
    raise HTTPException(
      status_code=status.HTTP_404_NOT_FOUND, detail="Wallet not found for this user."
    )

  raw_holdings=(
    db.query(models.Holding).filter(models.Holding.user_id == user_id).all()
  )

  active_rows = [h for h in raw_holdings if (h.available_qty + h.locked_qty) > 0]

  total_invested = Decimal("0.00")
  total_holdings_value = Decimal("0.00")
  sector_totals: dict[str, Decimal] = {}
  temp_items = []

  for h in active_rows:
    stock = h.stock
    total_qty = h.available_qty + h.locked_qty
    invested = (h.avg_buy_price * total_qty).quantize(Decimal("0.01"))
    current_val = (stock.current_price * total_qty).quantize(Decimal("0.01"))
    upnl = (current_val - invested).quantize(Decimal("0.01"))
    upnl_pct = _pct(upnl, invested)

    total_invested += invested
    total_holdings_value += current_val
    sector_totals[stock.sector] = sector_totals.get(stock.sector, Decimal("0.00")) + current_val

    temp_items.append((h, stock, total_qty, invested, current_val, upnl, upnl_pct))

  holdings_out = []
  risk_alerts = []

  for h, stock, total_qty, invested, current_val, upnl, upnl_pct in temp_items:
    weight_pct = _pct(current_val, total_holdings_value)
    holdings_out.append(
      HoldingItemOut(
        symbol=stock.symbol,
        company_name=stock.company_name,
        sector=stock.sector,
        available_qty=h.available_qty,
        locked_qty=h.locked_qty,
        total_qty=total_qty,
        avg_buy_price=h.avg_buy_price,
        current_price=stock.current_price,
        invested_value=invested,
        current_value=current_val,
        unrealized_pnl=upnl,
        unrealized_pnl_pct=upnl_pct,
        weight_pct=weight_pct,
      )
    )

    if weight_pct >= Decimal("35.00"):
      risk_alerts.append(
        f"Concentration Risk: {stock.symbol} is {weight_pct}% of your stock portfolio (recommended < 35%)."
      )

  for sector, sec_val in sector_totals.items():
    sec_pct = _pct(sec_val, total_holdings_value)
    if sec_pct >= Decimal("50.00"):
      risk_alerts.append(
        f"Sector Risk: {sec_pct}% of your stock holdings are in the {sector} sector."
      )

  total_cash = wallet.available_cash + wallet.locked_cash
  total_net_worth = total_cash + total_holdings_value
  if total_net_worth > Decimal("0.00") and _pct(total_cash, total_net_worth) < Decimal("10.00"):
    risk_alerts.append(f"Low Liquidity: Less than 10% of your net worth is in cash")

  sell_trades = (
    db.query(models.Trade)
    .filter(models.Trade.user_id == user_id, models.Trade.side == OrderSide.SELL.value)
    .all()
  )

  realized_pnl = sum(((t.realized_pnl or Decimal("0.00")) for t in sell_trades), Decimal("0.00"))
  winning_sells = sum(1 for t in sell_trades if(t.realized_pnl or Decimal("0.00")) > 0)
  win_rate_pct = _pct(Decimal(winning_sells), Decimal(len(sell_trades))) if sell_trades else Decimal("0.00")

  unrealized_pnl = total_holdings_value - total_invested
  total_pnl = unrealized_pnl + realized_pnl

  best_holding = max(holdings_out, key=lambda x : x.unrealized_pnl_pct).symbol if holdings_out else None
  worst_holding = min(holdings_out, key=lambda x: x.unrealized_pnl_pct).symbol if holdings_out else None

  nifty = db.query(models.Stock).filter(models.Stock.symbol == "NIFTY50").first()
  nifty_change = None

  if nifty and nifty.previous_close > Decimal("0.00"):
    nifty_change = _pct(nifty.current_price - nifty.previous_close, nifty.previous_close)

  return PortfolioOut(
    user_id=user_id,
    available_cash=wallet.available_cash,
    locked_cash=wallet.locked_cash,
    total_cash=total_cash,
    total_invested=total_invested,
    total_holdings_value=total_holdings_value,
    total_net_worth=total_net_worth,
    unrealized_pnl=unrealized_pnl,
    realized_pnl=realized_pnl,
    total_pnl=total_pnl,
    win_rate_pct=win_rate_pct,
    total_sell_trades=len(sell_trades),
    best_holding=best_holding,
    worst_holding=worst_holding,
    nifty50_day_change_pct=nifty_change,
    risk_alerts=risk_alerts,
    holdings=holdings_out,
  )