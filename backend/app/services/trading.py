from datetime import datetime, timezone
from decimal import Decimal, ROUND_HALF_UP

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app import models
from app.constants import EventType, OrderType, OrderSide, OrderStatus

FEE_RATE = Decimal("0.0005")
MIN_FEE = Decimal("1.00")

def calculate_fee(gross_amount: Decimal) -> Decimal:
  raw_fee = (gross_amount * FEE_RATE).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
  return max(raw_fee, MIN_FEE)

def _get_tradable_stock(db: Session, symbol : str) -> models.Stock:
  clean = symbol.strip().upper()
  stock = db.query(models.Stock).filter(models.Stock.symbol == clean).first()
  if not stock:
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Stock '{clean}' not found.")
  
  if stock.is_benchmark:
    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail=f"'{clean}' is a market benchmark and cannot be traded directly.",
    )
  
  if stock.current_price <= Decimal("0.00"):
    raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"No live price for '{clean}' yet. Call POST /stocks/refresh-prices first.")

  return stock

def _execute_market_buy(db: Session, wallet: models.Wallet, stock: models.Stock, quantity: int,  order_type: OrderType=OrderType.MARKET,limit_price: Decimal | None = None,) -> models.Order:
  now = datetime.now(timezone.utc)
  exec_price = stock.current_price
  gross = (exec_price * quantity).quantize(Decimal("0.01"))
  fee = calculate_fee(gross)
  total_cost = gross + fee

  if wallet.available_cash < total_cost:
    raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Insufficient cash. Need Rs. {total_cost}, have Rs. {wallet.available_cash}.")

  holding = (
    db.query(models.Holding)
    .filter(models.Holding.user_id == wallet.user_id, models.Holding.stock_id == stock.id)
    .with_for_update()
    .first()
  )

  if not holding:
    holding = models.Holding(
      user_id = wallet.user_id,
      stock_id = stock.id,
      available_qty = 0,
      locked_qty = 0,
      avg_buy_price = Decimal("0.00")
    )
    db.add(holding)
    db.flush()

  old_total_qty = holding.available_qty + holding.locked_qty
  old_cost = holding.avg_buy_price * old_total_qty
  new_total_qty = old_total_qty + quantity

  holding.avg_buy_price = ((old_cost + gross) / new_total_qty).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
  holding.available_qty += quantity
  wallet.available_cash -= total_cost

  order = models.Order(
    user_id = wallet.user_id,
    stock_id = stock.id,
    side=OrderSide.BUY.value,
    order_type=order_type.value,
    limit_price=limit_price,
    quantity=quantity,
    status=OrderStatus.FILLED.value,
    filled_at=now,
  )
  db.add(order)
  db.flush()

  trade = models.Trade(
    order_id=order.id,
    user_id=wallet.user_id,
    stock_id=stock.id,
    side=OrderSide.BUY.value,
    quantity=quantity,
    executed_price=exec_price,
    gross_amount=gross,
    fee=fee,
    net_amount=total_cost,
    realized_pnl=None,
    executed_at=now,
  )

  db.add(trade)

  db.add_all([
    models.Event(
      user_id=wallet.user_id,
      aggregate_type="order",
      aggregate_id=str(order.id),
      event_type=EventType.ORDER_PLACED.value,
      payload={"symbol": stock.symbol, "side": "BUY", "order_type": order_type.value, "quantity" : quantity},
    ),
    models.Event(
      user_id=wallet.user_id,
      aggregate_type="order",
      aggregate_id=str(order.id),
      event_type=EventType.TRADE_EXECUTED.value,
      payload={"symbol": stock.symbol, "side": "BUY", "quantity": quantity, "price": str(exec_price), "fee": str(fee)},
      ),
    models.Event(
      user_id=wallet.user_id,
      aggregate_type="wallet",
      aggregate_id=str(wallet.user_id),
      event_type=EventType.CASH_DEBITED.value,
      payload={"amount": str(total_cost), "order_id": order.id, "symbol": stock.symbol},
    ),
    models.Event(
      user_id=wallet.user_id,
      aggregate_type="holding",
      aggregate_id=f"{wallet.user_id}:{stock.symbol}",
      event_type=EventType.SHARES_CREDITED.value,
      payload={"symbol": stock.symbol, "quantity": quantity, "price": str(exec_price)},
    ),
  ])

  db.commit()
  db.refresh(order)
  return order

def _execute_market_sell(
    db: Session,
    wallet: models.Wallet,
    stock: models.Stock,
    quantity: int,
    order_type: OrderType=OrderType.MARKET,
    limit_price: Decimal |None = None,
) -> models.Order:
    now = datetime.now(timezone.utc)
    holding = (
        db.query(models.Holding)
        .filter(models.Holding.user_id == wallet.user_id, models.Holding.stock_id == stock.id)
        .with_for_update()
        .first()
    )
    if not holding or holding.available_qty < quantity:
        owned = holding.available_qty if holding else 0
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Insufficient shares of '{stock.symbol}'. Need {quantity}, have {owned} available.",
        )

    exec_price = stock.current_price
    gross = (exec_price * quantity).quantize(Decimal("0.01"))
    fee = calculate_fee(gross)
    net_credit = gross - fee
    realized_pnl = ((exec_price - holding.avg_buy_price) * quantity - fee).quantize(Decimal("0.01"))

    holding.available_qty -= quantity
    if holding.available_qty == 0 and holding.locked_qty == 0:
        holding.avg_buy_price = Decimal("0.00")
    wallet.available_cash += net_credit

    order = models.Order(
        user_id=wallet.user_id,
        stock_id=stock.id,
        side=OrderSide.SELL.value,
        order_type=order_type.value,
        limit_price=limit_price,
        quantity=quantity,
        status=OrderStatus.FILLED.value,
        filled_at=now,
    )
    db.add(order)
    db.flush()

    trade = models.Trade(
        order_id=order.id,
        user_id=wallet.user_id,
        stock_id=stock.id,
        side=OrderSide.SELL.value,
        quantity=quantity,
        executed_price=exec_price,
        gross_amount=gross,
        fee=fee,
        net_amount=net_credit,
        realized_pnl=realized_pnl,
        executed_at=now,
    )
    db.add(trade)

    db.add_all([
        models.Event(
            user_id=wallet.user_id,
            aggregate_type="order",
            aggregate_id=str(order.id),
            event_type=EventType.ORDER_PLACED.value,
            payload={"symbol": stock.symbol, "side": "SELL", "order_type": order_type.value, "quantity": quantity},
        ),
        models.Event(
            user_id=wallet.user_id,
            aggregate_type="order",
            aggregate_id=str(order.id),
            event_type=EventType.TRADE_EXECUTED.value,
            payload={"symbol": stock.symbol, "side": "SELL", "quantity": quantity, "price": str(exec_price), "fee": str(fee), "realized_pnl": str(realized_pnl)},
        ),
        models.Event(
            user_id=wallet.user_id,
            aggregate_type="holding",
            aggregate_id=f"{wallet.user_id}:{stock.symbol}",
            event_type=EventType.SHARES_DEBITED.value,
            payload={"symbol": stock.symbol, "quantity": quantity, "price": str(exec_price)},
        ),
        models.Event(
            user_id=wallet.user_id,
            aggregate_type="wallet",
            aggregate_id=str(wallet.user_id),
            event_type=EventType.CASH_CREDITED.value,
            payload={"amount": str(net_credit), "order_id": order.id, "symbol": stock.symbol, "realized_pnl": str(realized_pnl)},
        ),
    ])

    db.commit()
    db.refresh(order)
    return order

def _place_limit_order(db: Session, wallet: models.Wallet, stock: models.Stock, side: OrderSide, quantity: int, limit_price: Decimal) -> models.Order:
  limit_price = limit_price.quantize(Decimal("0.01"))

  if side == OrderSide.BUY and stock.current_price <= limit_price:
    return _execute_market_buy(db, wallet, stock, quantity, OrderType.LIMIT, limit_price)
  if side == OrderSide.SELL and stock.current_price >= limit_price:
    return _execute_market_sell(db, wallet, stock, quantity, OrderType.LIMIT, limit_price)

  if side == OrderSide.BUY:
    gross = (limit_price * quantity).quantize(Decimal("0.01"))
    lock_total = gross + calculate_fee(gross)

    if wallet.available_cash < lock_total:
      raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail=f"Insufficient cash to lock. Need Rs {lock_total}, have Rs. {wallet.available_cash}."
      )

    wallet.available_cash -= lock_total
    wallet.locked_cash += lock_total

    order = models.Order(
      user_id = wallet.user_id,
      stock_id = stock.id,
      side = OrderSide.BUY.value,
      order_type = OrderType.LIMIT.value,
      quantity = quantity,
      limit_price = limit_price,
      locked_amount = lock_total,
      status = OrderStatus.OPEN.value,
    )
    db.add(order)
    db.flush()

    db.add_all(
      [
        models.Event(
          user_id=wallet.user_id,
          aggregate_type="order",
          aggregate_id=str(order.id),
          event_type=EventType.ORDER_PLACED.value,
          payload={"symbol": stock.symbol, "side": "BUY", "order_type": "LIMIT", "quantity": quantity, "limit_price": str(limit_price)}, 
        ),

        models.Event(
          user_id=wallet.user_id,
          aggregate_type="wallet",
          aggregate_id=str(wallet.user_id),
          event_type=EventType.CASH_LOCKED.value,
          payload={"amount": str(lock_total), "order_id": order.id, "symbol": stock.symbol}, 
        ),
      ]
    )
    db.commit()
    db.refresh(order)
    return order

  # LIMIT SELL -> LOCK SHARES
  holding = (
    db.query(models.Holding)
    .filter(models.Holding.user_id == wallet.user_id, models.Holding.stock_id == stock.id)
    .with_for_update()
    .first()
  )

  if not holding or holding.available_qty < quantity:
    owned = holding.available_qty if holding else 0
    raise HTTPException(
      status_code=status.HTTP_400_BAD_REQUEST,
      detail=f"Insufficient shares of '{stock.symbol}' to lock. Need {quantity}, have {owned}."
    )

  holding.available_qty -= quantity
  holding.locked_qty += quantity

  order = models.Order(
    user_id=wallet.user_id,
    stock_id=stock.id,
    side=OrderSide.SELL.value,
    order_type=OrderType.LIMIT.value,
    quantity=quantity,
    limit_price=limit_price,
    locked_amount=Decimal("0.00"),
    status=OrderStatus.OPEN.value,
  )
  db.add(order)
  db.flush()

  db.add_all([
    models.Event(
      user_id=wallet.user_id,
      aggregate_type="order",
      aggregate_id=str(order.id),
      event_type=EventType.ORDER_PLACED.value,
      payload={"symbol": stock.symbol, "side": "SELL", "order_type": "LIMIT", "quantity": quantity, "limit_price": str(limit_price)},
    ),
    models.Event(
      user_id=wallet.user_id,
      aggregate_type="holding",
      aggregate_id=f"{wallet.user_id}:{stock.symbol}",
      event_type=EventType.SHARES_LOCKED.value,
      payload={"symbol": stock.symbol, "quantity": quantity, "order_id": order.id},
    ),
  ])

  db.commit()
  db.refresh(order)
  return order


def cancel_order(db: Session, order_id: int, user_id: int) -> models.Order:
  order = (
    db.query(models.Order)
    .filter(models.Order.id==order_id, models.Order.user_id==user_id)
    .with_for_update()
    .first()
  )

  if not order:
    raise HTTPException(
      status_code=status.HTTP_404_NOT_FOUND,
      detail=f"Order not found!"
    )
  if order.status != OrderStatus.OPEN.value:
    raise HTTPException(
      status_code=status.HTTP_400_BAD_REQUEST,
      detail=f"Cannot cancel order with status '{order.status}'. Only OPEN orders can be cancelled."
    )

  stock = db.query(models.Stock).filter(models.Stock.id == order.stock_id).first()

  if order.side == OrderSide.BUY.value:
    wallet = (
      db.query(models.Wallet)
      .filter(models.Wallet.user_id == user_id)
      .with_for_update()
      .first()
    )
    unlock_amt=order.locked_amount
    wallet.locked_cash -= unlock_amt
    wallet.available_cash += unlock_amt
    order.locked_amount=Decimal("0.00")

    db.add(
      models.Event(
        user_id=user_id,
        aggregate_type="wallet",
        aggregate_id=str(user_id),
        event_type=EventType.CASH_UNLOCKED.value,
        payload={"amount": str(unlock_amt), "order_id": order.id, "symbol": stock.symbol},
      )
    )
  else:
    holding = (
      db.query(models.Holding)
      .filter(models.Holding.user_id==user_id, models.Holding.stock_id==order.stock_id)
      .with_for_update()
      .first()
    )

    holding.locked_qty -= order.quantity
    holding.available_qty += order.quantity

    db.add(
      models.Event(
        user_id=user_id,
        aggregate_type="holding",
        aggregate_id=f"{user_id}:{stock.symbol}",
        event_type=EventType.SHARES_UNLOCKED.value,
        payload={"symbol": stock.symbol, "quantity": order.quantity, "order_id": order.id},
      )
    )

  order.status = OrderStatus.CANCELLED.value
  db.add(
    models.Event(
      user_id=user_id,
      aggregate_type="order",
      aggregate_id=str(order.id),
      event_type=EventType.ORDER_CANCELLED.value,
      payload={"symbol": stock.symbol, "side": order.side, "quantity": order.quantity},
    )
  )
  db.commit()
  db.refresh(order)
  return order


def place_order(
    db: Session,
    user_id: int,
    symbol: str,
    side: OrderSide,
    order_type: OrderType,
    quantity: int,
    limit_price: Decimal | None = None,
) -> models.Order:
  
  stock = _get_tradable_stock(db, symbol)
  wallet = (
    db.query(models.Wallet)
    .filter(models.Wallet.user_id == user_id)
    .with_for_update()
    .first()
  )
  if not wallet:
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Wallet not found for this user.")

  if order_type == OrderType.LIMIT:
    if limit_price is None:
      raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail="Limit price is required for limit order",
      )
    return _place_limit_order(db, wallet, stock, side, quantity, limit_price)

  if side == OrderSide.BUY:
    return _execute_market_buy(db, wallet, stock, quantity)
  return _execute_market_sell(db, wallet, stock, quantity)

def match_open_limit_orders(db: Session) -> list[int]:
  open_orders =(
    db.query(models.Order)
    .filter(models.Order.status == OrderStatus.OPEN.value)
    .order_by(models.Order.created_at.asc())
    .with_for_update()
    .all()
  )
  filled_order_ids = []
  now = datetime.now(timezone.utc)

  for order in open_orders:
    stock = db.query(models.Stock).filter(models.Stock.id == order.stock_id).first()
    if not stock or stock.current_price <= Decimal("0.00"):
      continue

    exec_price = stock.current_price
    if order.side == OrderSide.BUY.value and exec_price > order.limit_price:
      continue
    if order.side == OrderSide.SELL.value and exec_price < order.limit_price:
      continue

    wallet = (
      db.query(models.Wallet)
      .filter(models.Wallet.user_id==order.user_id)
      .with_for_update()
      .first()
    )

    holding = (
      db.query(models.Holding)
      .filter(models.Holding.user_id == order.user_id, models.Holding.stock_id==stock.id)
      .with_for_update()
      .first()
    )

    gross = (exec_price * order.quantity).quantize(Decimal("0.01"))
    fee = calculate_fee(gross)

    if order.side == OrderSide.BUY.value:
      actual_cost = gross + fee
      locked_amt = order.locked_amount

      if not holding:
        holding = models.Holding(
          user_id=order.user_id,
          stock_id=stock.id,
          available_qty=0,
          locked_qty=0,
          avg_buy_price=Decimal("0.00"),
        )
        db.add(holding)
        db.flush()

      old_total_qty = holding.available_qty + holding.locked_qty
      old_cost = holding.avg_buy_price * old_total_qty
      new_total_qty = old_total_qty + order.quantity
      holding.avg_buy_price = ((old_cost + gross) / new_total_qty).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
      holding.available_qty += order.quantity

      # Unlock full reserved cash, then debit actual cost(spare change stays in available cash)
      wallet.locked_cash -= locked_amt
      wallet.available_cash += (locked_amt - actual_cost)
      order.locked_amount = Decimal("0.00")
      db.add(
        models.Trade(
          order_id=order.id,
          user_id=order.user_id,
          stock_id=stock.id,
          side=OrderSide.BUY.value,
          quantity=order.quantity,
          executed_price=exec_price,
          gross_amount=gross,
          fee=fee,
          net_amount=actual_cost,
          realized_pnl=None,
          executed_at=now,
        )
      )
      db.add_all([
        models.Event(
          user_id=order.user_id,
          aggregate_type="wallet",
          aggregate_id=str(order.user_id),
          event_type=EventType.CASH_UNLOCKED.value,
          payload={"amount": str(locked_amt), "order_id": order.id, "symbol": stock.symbol},
        ),
        models.Event(
          user_id=order.user_id,
          aggregate_type="wallet",
          aggregate_id=str(order.user_id),
          event_type=EventType.CASH_DEBITED.value,
          payload={"amount": str(actual_cost), "order_id": order.id, "symbol": stock.symbol},
        ),
        models.Event(
          user_id=order.user_id,
          aggregate_type="holding",
          aggregate_id=f"{order.user_id}:{stock.symbol}",
          event_type=EventType.SHARES_CREDITED.value,
          payload={"symbol": stock.symbol, "quantity": order.quantity, "price": str(exec_price)},
        ),
      ])
    else:
      #LIMIT SELL Triggered: shares were already in holding.locked_qty
      net_credit = gross - fee
      realized_pnl = ((exec_price - holding.avg_buy_price) * order.quantity - fee).quantize(Decimal("0.01"))

      holding.locked_qty -= order.quantity
      if holding.available_qty == 0 and holding.locked_qty == 0:
        holding.avg_buy_price = Decimal("0.00")
      wallet.available_cash += net_credit

      db.add(
        models.Trade(
          order_id=order.id,
          user_id=order.user_id,
          stock_id=stock.id,
          side=OrderSide.SELL.value,
          quantity=order.quantity,
          executed_price=exec_price,
          gross_amount=gross,
          fee=fee,
          net_amount=net_credit,
          realized_pnl=realized_pnl,
          executed_at=now,
        )
      )
      db.add_all([
        models.Event(
          user_id=order.user_id,
          aggregate_type="holding",
          aggregate_id=f"{order.user_id}:{stock.symbol}",
          event_type=EventType.SHARES_UNLOCKED.value,
          payload={"symbol": stock.symbol, "quantity": order.quantity, "order_id": order.id},
        ),
        models.Event(
          user_id=order.user_id,
          aggregate_type="holding",
          aggregate_id=f"{order.user_id}:{stock.symbol}",
          event_type=EventType.SHARES_DEBITED.value,
          payload={"symbol": stock.symbol, "quantity": order.quantity, "price": str(exec_price)},
        ),
        models.Event(
          user_id=order.user_id,
          aggregate_type="wallet",
          aggregate_id=str(order.user_id),
          event_type=EventType.CASH_CREDITED.value,
          payload={"amount": str(net_credit), "order_id": order.id, "symbol": stock.symbol, "realized_pnl": str(realized_pnl)},
        ),
      ])
    order.status = OrderStatus.FILLED.value
    order.filled_at = now
    db.add(
      models.Event(
        user_id=order.user_id,
        aggregate_type="order",
        aggregate_id=str(order.id),
        event_type=EventType.TRADE_EXECUTED.value,
        payload={"symbol": stock.symbol, "side": order.side, "quantity": order.quantity, "price": str(exec_price), "fee": str(fee),}
      ),
    )
    filled_order_ids.append(order.id)

  db.commit()
  return filled_order_ids
