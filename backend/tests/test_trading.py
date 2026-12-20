from decimal import Decimal
from app import models



def _signup_and_login(client, email="rohan@example.com"):
  res = client.post(
    "/users",
    json={"email": email, "full_name": "Rohan Sharma", "password": "password123"},
  )
  assert res.status_code == 201

  login_res = client.post(
    "/auth/login",
    data={"username": email, "password": "password123"},
  )
  assert login_res.status_code == 200
  token = login_res.json()["access_token"]
  return {"Authorization": f"Bearer {token}"}

def _seed_tcs(db_session, price="2500.00"):
  stock = models.Stock(
    symbol="TCS",
    yahoo_symbol="TCS.NS",
    company_name="Tata Consultancy Services Ltd",
    sector="IT",
    current_price=Decimal(price),
    previous_close=Decimal(price),
    is_benchmark=False,
  )
  db_session.add(stock)
  db_session.commit()
  return stock

def test_unauthorized_portfolio_is_blocked(client):
  res = client.get("users/me/portfolio")
  assert res.status_code == 401

def test_signup_login_and_initial_event_replay(client):
  headers = _signup_and_login(client)

  me = client.get("/auth/me", headers=headers)
  assert me.status_code == 200
  assert me.json()['wallet']['available_cash'] == "100000.00"

  replay = client.get("/users/me/wallet/replay", headers=headers)
  assert replay.status_code == 200
  assert replay.json()['in_sync'] is True
  assert replay.json()["events_replayed"] == 1


def test_market_buy_sell_and_realized_pnl(client, db_session):
  headers = _signup_and_login(client)
  tcs = _seed_tcs(db_session, price="2500.00")

  buy_res = client.post(
    "/orders",
    json={"symbol": "TCS", "side": "BUY", "order_type": "MARKET", "quantity": 2},
    headers=headers,
  )
  assert buy_res.status_code == 201
  assert buy_res.json()['status'] == 'FILLED'

  # Simulate price rising to 2700.00
  tcs.current_price = Decimal("2700.00")
  db_session.commit()

  sell_res = client.post(
    "/orders",
    json={"symbol": "TCS", "side": "SELL", "order_type": "MARKET", "quantity": 1},
    headers=headers,
  )
  assert sell_res.status_code == 201

  portfolio = client.get("/users/me/portfolio", headers=headers).json()
  assert Decimal(portfolio['realized_pnl']) > Decimal("0.00")
  assert portfolio['win_rate_pct'] == "100.00"

  replay = client.get("/users/me/wallet/replay", headers=headers).json()
  assert replay['in_sync'] is True


def test_limit_buy_lock_cancel_and_prevent_double_cancel(client, db_session):
  headers = _signup_and_login(client)
  tcs = _seed_tcs(db_session, price="2500.00")

  order_res = client.post(
    "/orders",
    json={
      "symbol": "TCS",
      "side": "BUY",
      "order_type": "LIMIT",
      "quantity": 2,
      "limit_price": "2000.00",
    },
    headers=headers,
  )
  assert order_res.status_code == 201
  order_id = order_res.json()["id"]
  assert order_res.json()["status"] == 'OPEN'
  assert order_res.json()['locked_amount'] == "4002.00"

  cancel_res = client.post(f"/orders/{order_id}/cancel", headers=headers)
  assert cancel_res.status_code == 200
  assert cancel_res.json()["status"] == "CANCELLED"

  #Second cancel MUST fail (no double refund)
  second_cancel = client.post(f"/orders/{order_id}/cancel", headers=headers)
  assert second_cancel.status_code == 400

  replay = client.get("/users/me/wallet/replay", headers=headers)
  assert replay.json()['in_sync'] is True
  assert replay.json()["projected_locked_cash"] == "0.00"

def test_limit_buy_auto_trigger_refunds_spare_change(client, db_session):
  headers=_signup_and_login(client)
  tcs=_seed_tcs(db_session, price="2500.00")

  order_res=client.post(
    "/orders",
    json={
      "symbol":"TCS",
      "side": "BUY",
      "order_type": "LIMIT",
      "quantity": 1,
      "limit_price": "2400.00",
    },
    headers=headers,
  )
  assert order_res.status_code == 201
  assert order_res.json()["locked_amount"] == "2401.20"
  order_id = order_res.json()['id']

  # Price drops to 2300.00 -> trigger matcher
  tcs.current_price = Decimal("2300.00")
  db_session.commit()

  match_res = client.post("/orders/match-open")
  assert match_res.status_code == 200
  assert order_id in match_res.json()['filled_order_ids']

  portfolio = client.get("/users/me/portfolio", headers=headers).json()
  assert len(portfolio["holdings"]) == 1
  assert portfolio['holdings'][0]['available_qty'] == 1
  assert portfolio["available_cash"] == "97698.85"
  assert portfolio["locked_cash"] == "0.00"

  replay = client.get("/users/me/wallet/replay",headers=headers).json()
  assert replay['in_sync'] is True

def test_limit_sell_locks_shares_blocks_overall_and_cancel_unlocks(client, db_session):
  headers=_signup_and_login(client)
  _seed_tcs(db_session, price="2500.00")

  # Buy 2 shares first
  buy_res=client.post(
    "/orders",
    json={"symbol": "TCS", "side": "BUY", "order_type": "MARKET", "quantity": 2},
    headers=headers,
  )
  assert buy_res.status_code == 201

  # Place Limit SELL at 2900.00 -> Locks both shares
  sell_limit = client.post(
    "/orders",
    json={
      "symbol": "TCS",
      "side": "SELL",
      "order_type": "LIMIT",
      "quantity": 2,
      "limit_price": "2900.00",
    },
    headers=headers,
  )
  assert sell_limit.status_code==201
  order_id = sell_limit.json()['id']
  assert sell_limit.json()['status'] == 'OPEN'

  #Check 0 available, 2 locked
  portfolio=client.get(
    "/users/me/portfolio",headers=headers
  ).json()
  assert portfolio['holdings'][0]['available_qty'] == 0
  assert portfolio['holdings'][0]['locked_qty'] == 2

  # Try selling 1 more share right now -> Must fail (shares are locked)
  oversell = client.post(
    "/orders",
    json={"symbol": "TCS", "side": "SELL", "order_type": "MARKET", "quantity": 1},
    headers=headers,
  )
  assert oversell.status_code == 400

  # Cancel Limit SELL -> shares unlock back to available qty
  cancel_res = client.post(f"/orders/{order_id}/cancel", headers=headers)
  assert cancel_res.status_code == 200
  assert cancel_res.json()['status'] == "CANCELLED"

  portfolio_after= client.get("/users/me/portfolio", headers=headers).json()
  assert portfolio_after["holdings"][0]["available_qty"] == 2
  assert portfolio_after["holdings"][0]["locked_qty"] == 0


def test_limit_sell_auto_trigger_updates_realized_pnl(client, db_session):
  headers = _signup_and_login(client)
  tcs = _seed_tcs(db_session, price="2500.00")

  buy_res = client.post(
    "/orders",
    json={"symbol": "TCS", "side": "BUY", "order_type": "MARKET", "quantity": 2},
    headers=headers,
  )
  assert buy_res.status_code == 201

  sell_limit = client.post(
    "/orders",
    json={
      "symbol": "TCS",
      "side": "SELL",
      "order_type": "LIMIT",
      "quantity": 2,
      "limit_price": "2800.00",
    },
    headers=headers,
  )
  assert sell_limit.status_code == 201
  order_id = sell_limit.json()["id"]

  # Price rises above 2800 -> trigger matcher!
  tcs.current_price = Decimal("2850.00")
  db_session.commit()

  match_res = client.post("/orders/match-open")
  assert match_res.status_code == 200
  assert order_id in match_res.json()["filled_order_ids"]

  portfolio = client.get("/users/me/portfolio", headers=headers).json()
  assert portfolio["holdings"] == []
  assert Decimal(portfolio["realized_pnl"]) > Decimal("0.00")
  assert portfolio["win_rate_pct"] == "100.00"

  replay = client.get("/users/me/wallet/replay", headers=headers).json()
  assert replay["in_sync"] is True


def test_sandbox_reset_and_events_stay_in_sync(client, db_session):
  headers = _signup_and_login(client)
  _seed_tcs(db_session, price="2500.00")

  client.post(
    "/orders",
    json={"symbol": "TCS", "side": "BUY", "order_type": "MARKET", "quantity": 1},
    headers=headers,
  )
  client.post(
    "/orders",
    json={"symbol": "TCS", "side": "BUY", "order_type": "LIMIT", "quantity": 1, "limit_price": "2000.00"},
    headers=headers,
  )

  reset_res = client.post("/users/me/reset", headers=headers)
  assert reset_res.status_code == 200
  assert reset_res.json()["available_cash"] == "100000.00"
  assert reset_res.json()["locked_cash"] == "0.00"

  portfolio = client.get("/users/me/portfolio", headers=headers).json()
  assert portfolio["holdings"] == []

  replay = client.get("/users/me/wallet/replay", headers=headers).json()
  assert replay["in_sync"] is True

  events_res = client.get("/users/me/events", headers=headers)
  assert events_res.status_code == 200
  assert events_res.json()[0]["event_type"] == "SANDBOX_RESET"


def test_forgot_and_reset_password_flow(client):
  _signup_and_login(client, email="reset@example.com")

  forgot = client.post("/auth/forgot-password", json={"email": "reset@example.com"})
  assert forgot.status_code == 200
  token = forgot.json()["dev_reset_token"]
  assert token

  reset = client.post(
    "/auth/reset-password",
    json={"token": token, "new_password": "newpassword456"},
  )
  assert reset.status_code == 200

  # Old password fails, new password works
  old_login = client.post("/auth/login", data={"username": "reset@example.com", "password": "password123"})
  assert old_login.status_code == 401
  new_login = client.post("/auth/login", data={"username": "reset@example.com", "password": "newpassword456"})
  assert new_login.status_code == 200


def test_news_feed_returns_company_articles(client, db_session):
  tcs = _seed_tcs(db_session, price="2500.00")
  db_session.add(
    models.CompanyNews(
      stock_id=tcs.id,
      title="TCS signs multi-year cloud transformation deal",
      summary="Major enterprise deal announced in Q4.",
      image_url="https://example.com/tcs.jpg",
      article_url="https://example.com/article-1",
      source_name="Mint",
    )
  )
  db_session.commit()

  res = client.get("/stocks/news/feed")
  assert res.status_code == 200
  data = res.json()
  assert len(data) == 1
  assert data[0]["symbol"] == "TCS"
  assert data[0]["image_url"] == "https://example.com/tcs.jpg"