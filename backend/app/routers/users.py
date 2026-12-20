import hashlib
import secrets
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app import models
from app.constants import EventType, OrderStatus
from app.database import get_db
from app.schemas import DepositRequest, EventOut, UserCreate, UserOut, WalletOut, WalletReplayOut, PortfolioOut, HoldingItemOut
from app.services.portfolio import build_user_portfolio
from app.auth import get_current_user, hash_password

router = APIRouter(prefix="/users", tags=["Users & Wallet"])


@router.post("", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def create_user(payload: UserCreate, db: Session = Depends(get_db)):
    existing = db.query(models.User).filter(models.User.email == payload.email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email is already registered.",
        )

    starting_cash = Decimal("100000.00")

    user = models.User(
        email=payload.email,
        full_name=payload.full_name,
        hashed_password=hash_password(payload.password),
    )
    db.add(user)
    db.flush()

    wallet = models.Wallet(
        user_id=user.id,
        available_cash=starting_cash,
        locked_cash=Decimal("0.00"),
    )
    db.add(wallet)

    event = models.Event(
        user_id=user.id,
        aggregate_type="wallet",
        aggregate_id=str(user.id),
        event_type=EventType.SANDBOX_INITIALIZED.value,
        payload={
            "amount": str(starting_cash),
            "currency": "INR",
            "reason": "Initial sandbox balance",
        },
    )
    db.add(event)
    db.commit()
    db.refresh(user)
    return user


@router.post("/me/deposit", response_model=WalletOut)
def deposit_cash(
    payload: DepositRequest,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    wallet = (
        db.query(models.Wallet)
        .filter(models.Wallet.user_id == current_user.id)
        .with_for_update()
        .first()
    )
    if not wallet:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Wallet not found for this user.",
        )

    deposit_amount = payload.amount.quantize(Decimal("0.01"))
    wallet.available_cash += deposit_amount

    event = models.Event(
        user_id=current_user.id,
        aggregate_type="wallet",
        aggregate_id=str(current_user.id),
        event_type=EventType.CASH_DEPOSITED.value,
        payload={
            "amount": str(deposit_amount),
            "currency": "INR",
        },
    )
    db.add(event)
    db.commit()
    db.refresh(wallet)
    return wallet


@router.get("/me/wallet/replay", response_model=WalletReplayOut)
def replay_wallet(current_user: models.User=Depends(get_current_user), db: Session = Depends(get_db)):
    wallet = db.query(models.Wallet).filter(models.Wallet.user_id == current_user.id).first()
    if not wallet:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Wallet not found for this user.",
        )

    events = (
        db.query(models.Event)
        .filter(
            models.Event.user_id == current_user.id,
            models.Event.aggregate_type == "wallet",
        )
        .order_by(models.Event.id.asc())
        .all()
    )

    replayed_available = Decimal("0.00")
    replayed_locked = Decimal("0.00")

    for ev in events:
        amt = Decimal(ev.payload["amount"])
        if ev.event_type in (
            EventType.SANDBOX_INITIALIZED.value,
            EventType.CASH_DEPOSITED.value,
            EventType.CASH_CREDITED.value,
        ):
            replayed_available += amt
        elif ev.event_type == EventType.CASH_DEBITED.value:
            replayed_available -= amt
        elif ev.event_type == EventType.CASH_LOCKED.value:
            replayed_available -= amt
            replayed_locked += amt
        elif ev.event_type == EventType.CASH_UNLOCKED.value:
            replayed_locked -= amt
            replayed_available += amt
        elif ev.event_type == EventType.SANDBOX_RESET.value:
            replayed_available = amt
            replayed_locked = Decimal("0.00")

    in_sync = (
        replayed_available == wallet.available_cash
        and replayed_locked == wallet.locked_cash
    )

    return WalletReplayOut(
        user_id=current_user.id,
        events_replayed=len(events),
        replayed_available_cash=replayed_available,
        projected_available_cash=wallet.available_cash,
        replayed_locked_cash=replayed_locked,
        projected_locked_cash=wallet.locked_cash,
        in_sync=in_sync,
    )

@router.get("/me/portfolio", response_model=PortfolioOut)
def get_portfolio(current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    return build_user_portfolio(db, current_user.id)


@router.get("/me/events", response_model=list[EventOut])
def list_my_events(current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    return (
        db.query(models.Event)
        .filter(models.Event.user_id == current_user.id)
        .order_by(models.Event.id.desc())
        .limit(100)
        .all()
    )


@router.post("/me/reset", response_model=WalletOut)
def reset_sandbox(current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    wallet = (
        db.query(models.Wallet)
        .filter(models.Wallet.user_id == current_user.id)
        .with_for_update()
        .first()
    )
    if not wallet:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Wallet not found for this user.",
        )

    open_orders = (
        db.query(models.Order)
        .filter(
            models.Order.user_id == current_user.id,
            models.Order.status == OrderStatus.OPEN.value,
        )
        .with_for_update()
        .all()
    )
    for order in open_orders:
        order.status = OrderStatus.CANCELLED.value
        order.locked_amount = Decimal("0.00")

    holdings = (
        db.query(models.Holding)
        .filter(models.Holding.user_id == current_user.id)
        .with_for_update()
        .all()
    )
    for h in holdings:
        h.available_qty = 0
        h.locked_qty = 0
        h.avg_buy_price = Decimal("0.00")

    reset_cash = Decimal("100000.00")
    wallet.available_cash = reset_cash
    wallet.locked_cash = Decimal("0.00")

    db.add(
        models.Event(
            user_id=current_user.id,
            aggregate_type="wallet",
            aggregate_id=str(current_user.id),
            event_type=EventType.SANDBOX_RESET.value,
            payload={
                "amount": str(reset_cash),
                "currency": "INR",
                "reason": "User reset sandbox account",
            },
        )
    )
    db.commit()
    db.refresh(wallet)
    return wallet