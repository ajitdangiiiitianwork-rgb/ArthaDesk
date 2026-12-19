from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app import models
from app.database import get_db
from app.schemas import OrderCreate, OrderOut, TradeOut
from app.services.trading import place_order, cancel_order, match_open_limit_orders
from app.auth import get_current_user
from app.metrics import ORDERS_PROCESSED_TOTAL

router = APIRouter(prefix="/orders", tags=["Orders & Trades"])


@router.post("", response_model=OrderOut, status_code=status.HTTP_201_CREATED)
def submit_order(payload: OrderCreate, current_user: models.User=Depends(get_current_user) , db: Session = Depends(get_db)):
    order = place_order(
        db=db,
        user_id=current_user.id,
        symbol=payload.symbol,
        side=payload.side,
        order_type=payload.order_type,
        quantity=payload.quantity,
        limit_price=payload.limit_price,
    )

    ORDERS_PROCESSES_TOTAL.labels(
        side=order.side, order_type=order.order_type, status=order.status
    ).inc()
    return order


@router.get("/user/me", response_model=list[OrderOut])
def list_user_orders(current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    return (
        db.query(models.Order)
        .filter(models.Order.user_id == current_user.id)
        .order_by(models.Order.created_at.desc())
        .all()
    )


@router.get("/trades/me", response_model=list[TradeOut])
def list_user_trades(current_user: models.User=Depends(get_current_user), db: Session = Depends(get_db)):
    return (
        db.query(models.Trade)
        .filter(models.Trade.user_id == current_user.id)
        .order_by(models.Trade.executed_at.desc())
        .all()
    )

@router.post("/{order_id}/cancel", response_model=OrderOut)
def cancel_open_order(order_id: int, current_user: models.User=Depends(get_current_user), db: Session = Depends(get_db)):
    order = cancel_order(db=db, order_id=order_id, user_id=current_user.id)
    ORDERS_PROCESSED_TOTAL.labels(
    side=order.side, order_type=order.order_type,   status=order.status
    ).inc()
    return order

@router.post("/match-open")
def run_limit_matcher(db: Session = Depends(get_db)):
    filled = match_open_limit_orders(db)
    return {"filled_order_ids": filled, "count": len(filled)}