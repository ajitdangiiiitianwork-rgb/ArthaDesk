from prometheus_client import Counter

ORDERS_PROCESSES_TOTAL = Counter(
  "arthadesk_orders_total",
  "Total trading orders processed by Arthadesk",
  ["side", "order_type", "status"],
)

CACHE_EVENTS_TOTAL = Counter(
  "arthadesk_cache_events_total",
  "Redis cache hits and misses for stock endpoints",
  ["endpoint", "result"],
)