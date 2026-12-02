# DESIGN — BTC 24h race bot (`btc-race-24h-20261201-1800`)

Competition: `btc-race-24h-20261201-1800`, "Race a BTC trading bot live for
24 hours", $100, top 50. Entries close 2026-12-02T18:00:00Z; race runs
2026-12-03 02:15 – 2026-12-04 02:15 CST. $1,000 paper, 1,440 one-minute
cbBTC bars, orders fill at the next bar's open, 4 bps fee + 2 bps slippage
+ pool impact (~26 bps per full-size round trip). Dev gate: net PnL > $0
on the published 24h dev window.

## The dev window (2026-12-01 18:00 UTC – 2026-12-02 18:00 UTC)

- Open $58,894 → close $60,463 (+2.7% net).
- Early dip to $57,832 at bar 149, then a steady grind up to a peak of
  $61,401 at bar 1029, then sideways-down drift into the close.
- Buy-and-hold $1,000 from bar 0: +$25.26, max drawdown 1.94%, fees $0.81.

## Strategy: sliced buy-and-hold with an early exit

- **Entry:** 10 × $100 buys on batches 0–9.
- **Exit:** 10 slices of 1/10 of the remaining position on batches
  1020–1029, flat ~7h before the window ends.
- **Sweep:** after the exit phase, any leftover position (an exit slice
  the market refused) is sold in full on the next batch, so the bot never
  leaves a position to the harness's end-of-window flatten. Never fires
  on the dev window (every exit slice fills).
- **Dev result:** net PnL **+$44.11**, 20 trades, max drawdown 1.46%,
  fees $0.82 (backtester with the harness's exact integer fill model;
  reproduced by `grade-local` — see below).

## What else was tried on this dev window (all with the same fill model)

| Strategy | Net PnL | Notes |
|---|---|---|
| Buy-and-hold $1,000 @ bar 0 | +$25.26 | 2 trades, DD 1.94% |
| Sliced entry@0, exit@1020 (chosen) | **+$44.11** | 20 trades, DD 1.46% |
| Sliced entry@0, exit@1000–1100 | +$42.40…+$44.11 | broad plateau, not a knife edge |
| Sliced entry@0, exit@1250 | +$39.20 | previous field's winner, still fine here |
| Dip entry@140, exit@1020 | +$56.22 | **rejected**: tuned to this window's exact trough bar (149); would not generalise |
| EMA cross 5/30, 8/21, 12/26, 10/50 | -$48…-$107 | 38–74 trades, fees $15–$28 — churn |
| Bollinger mean reversion 20/30/60 | -$4…-$56 | 14–50 trades |
| Hourly momentum 60-bar, thr 50/100 bps | -$5.93 / +$30.91 | thr 100 bps ≈ buy-and-hold with 2 trades |
| Trailing-stop exit (0.3–1.0% drop) | -$14…+$33 | exits on the first 1-minute pullback (bar 265) — 1-minute noise is too big for a trailing stop |

Rejected on purpose: the dip-entry variant (+$56.22) and any rule that
keys on this window's exact trough/peak bars. The chosen exit plateau
(bars 1000–1100 all clear +$42) is broad, and the entry is just "buy at
the start", so the bot is a shape, not a fitted timestamp.

## Verification

- Backtester: `~/workspace/makefun/btc-race-24h-20261201/sweep.py`
  (harness-exact integer fill model, reused from the 11-30 field's
  tooling; local tooling only, not part of the entry).
- `grade-local --driver process` on this repository reproduces the
  backtester's +$44.11.
- Guardrails: 20 trades (>= 1), max drawdown 1.46% (<= 25%).
- Deterministic: no randomness, no wall clock, no environment reads;
  two executions produce identical action logs.
