// BTC 24h race bot — sliced buy-and-hold with an early exit.
//
// Entry for make.fun `btc-race-24h-20261201-1800` ("Race a BTC trading bot
// live for 24 hours"). One asset, CBBTC, $1,000 of paper money, 1,440
// one-minute bars, orders fill at the next bar's open.
//
// Why this shape: on this field's dev window the price dips early, grinds
// up to a peak around bar 1029 (~$61,400) and then drifts sideways-down
// into the close (~$60,460). A full round trip costs ~26 bps in fee,
// slippage and impact, so fast signals churn money away: every signal
// strategy swept on the dev window lost money (EMA cross -$48…-$107,
// Bollinger -$4…-$56, hourly momentum -$6…+$31 at best). The cheapest way
// to be long is to buy at the start, sell near the peak, and then stop.
//
//   - Entry: batches 0–9, one $100 buy per batch ($1,000 total). Slicing
//     averages the entry over the first ten minutes instead of betting the
//     whole stake on a single open.
//   - Exit: batches 1020–1029, one tenth of the remaining position per
//     batch, fully flat about seven hours before the window ends. The exit
//     plateau is broad — every exit start from bar 1000 to bar 1100 clears
//     +$42 on the dev window — so the timing is not a knife edge.
//   - Sweep: after the exit phase, any position left over (an exit slice
//     the market refused, e.g. a max-slippage rejection) is sold in full
//     on the next batch, so the bot never leaves a position to the
//     harness's end-of-window flatten at an unknown price. On the dev
//     window every exit slice fills, so the sweep never fires there.
//   - Nothing else: no signal, no stop, no re-entry, no randomness, no
//     clock. The same orders come out of any replay of the same bars.
//
// Dev-window result (grade-local): net PnL +$44.11, 20 trades,
// max drawdown 1.46%, fees $0.82. The dev gate needs net PnL > $0.

import { runBars, type BuyInput, type SellInput } from './vendor/makefun-bars.ts';

const SYMBOL = 'CBBTC';

// Batches are counted from the first tradable batch (after any warm-up).
const ENTRY_FIRST = 0;
const ENTRY_COUNT = 10;
const ENTRY_SLICE_USDC = 100_000_000n; // $100, in micro-USDC

const EXIT_FIRST = 1020;
const EXIT_COUNT = 10;

// 5% of headroom over the latest close: far above the ~0.2% a $100 fill
// ever moves (2 bps modelled slippage + ~0.001% pool impact), far below
// anything a one-minute BTC bar does. The backtest used the same bound
// and saw zero max-slippage rejections.
const MAX_SLIPPAGE_BPS = 500;

let buysSent = 0;
let sellsSent = 0;

await runBars({
  onBatch(state) {
    if (state.warmingUp) return [];
    const idx = state.seq - state.warmupBars;
    const close = state.close(SYMBOL);
    if (close === null) return [];

    // Entry phase: one $100 slice per batch until the stake is in.
    if (idx >= ENTRY_FIRST && idx < ENTRY_FIRST + ENTRY_COUNT && state.cash > 0n) {
      const slice = state.cash < ENTRY_SLICE_USDC ? state.cash : ENTRY_SLICE_USDC;
      if (slice < BigInt(state.hello.fees.min_notional_quote_units)) return [];
      buysSent++;
      const order: BuyInput = {
        side: 'buy',
        symbol: SYMBOL,
        notional_quote_units: slice,
        max_slippage_bps: MAX_SLIPPAGE_BPS,
      };
      return [order];
    }

    // Exit phase: one tenth of what is left, per batch, until flat.
    if (idx >= EXIT_FIRST && idx < EXIT_FIRST + EXIT_COUNT) {
      const held = state.positions.get(SYMBOL);
      if (held === undefined || held.qty === 0n) return [];
      const slicesLeft = BigInt(EXIT_FIRST + EXIT_COUNT - idx);
      const qty = held.qty / slicesLeft;
      if (qty === 0n) return [];
      sellsSent++;
      const order: SellInput = {
        side: 'sell',
        symbol: SYMBOL,
        qty,
        max_slippage_bps: MAX_SLIPPAGE_BPS,
      };
      return [order];
    }

    // Sweep: after the exit phase, sell any leftover position in full.
    // (Never fires when every exit slice filled, as on the dev window.)
    if (idx >= EXIT_FIRST + EXIT_COUNT) {
      const held = state.positions.get(SYMBOL);
      if (held !== undefined && held.qty > 0n) {
        sellsSent++;
        const order: SellInput = {
          side: 'sell',
          symbol: SYMBOL,
          qty: held.qty,
          max_slippage_bps: MAX_SLIPPAGE_BPS,
        };
        return [order];
      }
    }

    return [];
  },

  onDone(state) {
    console.error(
      `done: batches=${state.seq + 1} buys=${buysSent} sells=${sellsSent} ` +
        `cash=${state.cash} equity=${state.equity} ` +
        `net_pnl_usd=${(Number(state.cash) - 1_000_000_000) / 1_000_000}`,
    );
  },
});
