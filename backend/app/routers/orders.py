from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app import models
from app.database import get_db
from app.schemas import OrderCreate, OrderOut, TradeOut
from app.services.trading import place_order, cancel_order, match_open_limit_orders

router = APIRouter(prefix="/orders", tags=["Orders & Trades"])


@router.post("", response_model=OrderOut, status_code=status.HTTP_201_CREATED)
def submit_order(payload: OrderCreate, db: Session = Depends(get_db)):
    return place_order(
        db=db,
        user_id=payload.user_id,
        symbol=payload.symbol,
        side=payload.side,
        order_type=payload.order_type,
        quantity=payload.quantity,
        limit_price=payload.limit_price,
    )


@router.get("/user/{user_id}", response_model=list[OrderOut])
def list_user_orders(user_id: int, db: Session = Depends(get_db)):
    return (
        db.query(models.Order)
        .filter(models.Order.user_id == user_id)
        .order_by(models.Order.created_at.desc())
        .all()
    )


@router.get("/trades/{user_id}", response_model=list[TradeOut])
def list_user_trades(user_id: int, db: Session = Depends(get_db)):
    return (
        db.query(models.Trade)
        .filter(models.Trade.user_id == user_id)
        .order_by(models.Trade.executed_at.desc())
        .all()
    )

@router.post("/{order_id}/cancel", response_model=OrderOut)
def cancel_open_order(order_id: int, user_id: int, db: Session = Depends(get_db)):
    return cancel_order(db=db, order_id=order_id, user_id=user_id)

@router.post("/match-open")
def run_limit_matcher(db: Session = Depends(get_db)):
    filled = match_open_limit_orders(db)
    return {"filled_order_ids": filled, "count": len(filled)}