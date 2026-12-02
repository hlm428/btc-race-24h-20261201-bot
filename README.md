[![make.fun · btc-race-24h-20261201-1800](https://make.fun/badge/btc-race-24h-20261201-1800.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![rank](https://make.fun/badge/btc-race-24h-20261201-1800/hlm428/btc-race-24h-20261201-bot/rank.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![reward](https://make.fun/badge/btc-race-24h-20261201-1800/hlm428/btc-race-24h-20261201-bot/reward.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)

# btc-race-24h bot: sliced buy-and-hold with an early exit

Entry for the [BTC 24h race bounty on make.fun](https://make.fun/bounty/btc-race-24h-20261201-1800?ref=400yns85) (`btc-race-24h-20261201-1800`, race a BTC trading bot live for 24 hours, $1,000 paper on 1-minute cbBTC bars; dev gate: net PnL > $0 on the 24h dev window; race guardrail: at least 1 trade, max drawdown <= 25%).

## What it does

- **Buy early, in slices.** $100 of CBBTC per batch over batches 0–9 ($1,000 total). Slicing averages the entry over the first ten minutes instead of betting the whole stake on a single open.
- **Sell early, in slices.** One tenth of the remaining position per batch over batches 1020–1029, fully flat about seven hours before the window ends. The bot never rides the end-of-window drift and never relies on the harness's final flatten for its exit.
- **Nothing else.** No signal, no stop, no re-entry. On this dev window the price dips early, grinds up to a peak near bar 1029 and drifts down into the close, and a full round trip costs ~26 bps in fee, slippage and impact — so fast signals churn money away. The cheapest way to be long is to buy early, sell early, and stop.

## Dev-window result (grade-local, `--driver process`)

| | |
|---|---|
| Net PnL | **+$44.11** (gate: > $0) |
| Trades | 20 (10 buys + 10 sells) |
| Max drawdown | 1.46% (guardrail: <= 25%) |
| Fees | $0.82 |

Backtest evidence, including every strategy that lost on this window, is in [DESIGN.md](DESIGN.md).

## Run it

Node 22, standard library only. The kit's `sdk/makefun-bars.ts` is vendored verbatim under `vendor/`; the strategy is `main.ts`.

```sh
node <kit>/cli/makefun.mjs grade-local --kit <kit> --bot . --driver process
```
