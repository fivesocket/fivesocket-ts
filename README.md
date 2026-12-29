# fivesocket

MetaTrader 5 (MT5) REST API client for TypeScript and JavaScript: the official SDK for the [FiveSocket MT5 REST API](https://fivesocket.com/mt5-rest-api).

Call your MetaTrader 5 account from Node.js, Bun, Deno, Cloudflare Workers, or the browser over HTTPS. No Windows PC, no VPS, no Wine setup, and no open MT5 terminal.

- Overview & endpoints: [fivesocket.com/mt5-rest-api](https://fivesocket.com/mt5-rest-api)
- API reference: [docs.fivesocket.com](https://docs.fivesocket.com)

This package has zero runtime dependencies. It uses the platform `fetch` implementation and ships ESM, CommonJS, and TypeScript declarations.

## Install

```bash
npm install fivesocket
```

Requires Node.js 20 or newer (or another runtime with global `fetch` and `crypto.randomUUID`).

## Auth

1. Create an account at [fivesocket.com](https://fivesocket.com) and link an MT5 demo or live account in the dashboard.
2. Create an API key in the dashboard. Use a `data:read` key for reads. Add `trading:execute` only when you need to place, modify, cancel, or close orders.
3. Export your key and account ID:

```bash
export FIVESOCKET_KEY="mt5_live_..."
export FIVESOCKET_ACCOUNT_ID="acc_..."
```

The client sends `Authorization: Bearer <api-key>` on every request.

## Quick start

```ts
import { FiveSocket } from "fivesocket"

const client = new FiveSocket()
const accountId = process.env.FIVESOCKET_ACCOUNT_ID!

const balance = await client.getBalance(accountId)
const positions = await client.listPositions(accountId)
const snapshot = await client.getSnapshot(accountId)

console.log(balance.equity, positions.positions.length, snapshot.recentTrades.data.length)
```

## Symbols

Find your broker's exact symbol names (such as `XAUUSDm` or `EURUSD.raw`) before requesting quotes, specifications, or candles:

```ts
const matches = await client.searchSymbols(accountId, { search: "gold", limit: 5 })
console.log(matches.total)
for (const item of matches.data) {
    console.log(item.symbol, item.tradable, item.description, item.path)
}
```

Leave `search` out to list every symbol a page at a time (`limit` 1 to 1,000, default 100), following `nextCursor` until it is `null`.

Each symbol from `listSymbols` or `listExecutionSymbols` may carry `commission`: the broker's rules (`status`, `roundTripPerLot`, `currencyDigits`, `rules`). Open positions may carry the commission already charged. A missing value means unknown, never free. See [Symbol commissions](https://docs.fivesocket.com/#commissions).

## Candles

```ts
const candles = await client.getCandles(accountId, {
    symbol: "EURUSD",
    timeframe: "H1",
    count: 100,
})

console.log(candles.data.at(-1))
```

Range pages walk backward: keep `from`, `symbol`, `timeframe`, and `limit`, and replace `to` with `nextTo` until it is null.

## Prop status

```ts
const status = await client.getPropStatus(accountId)
console.log(status.calculated.roomLeftToday, status.calculated.bindingRule)
```

Set the firm, program, and initial balance on the Accounts page first. An account with no program returns `prop_program_not_set`.

Free browser calculators live at [fivesocket.com/tools](https://fivesocket.com/tools).

## Backtest

```ts
const run = await client.runBacktest(accountId, {
    rule: {
        symbol: "EURUSD",
        timeframe: "H1",
        from: "2025-01-01T00:00:00Z",
        to: "2025-06-01T00:00:00Z",
        entries: [{
            side: "long",
            when: {
                kind: "crossesAbove",
                left: { kind: "sma", period: 20 },
                right: { kind: "sma", period: 50 },
            },
        }],
        stop: { kind: "atr", period: 14, multiple: 1.5 },
        risk: { kind: "percentOfBalance", value: 1 },
        initialBalance: 10000,
    },
    includeTrades: true,
})

console.log(run.calculated.metrics)
```

## Placing orders safely

Execution routes require the `trading:execute` scope. Before enabling it:

- Configure an exact symbol allowlist and per-symbol `maxVolume` caps with `configureExecution`. Closing volume is bounded by the live position instead.
- An investor (read-only) password links as `readOnly: true`. Reads still work. Every execution mutation returns `read_only_credentials`.
- On a prop-firm account, FiveSocket checks new orders and risk-increasing changes before broker dispatch. Refusals come back as a stored command with `outcome: "rejected"` and `propRefusal` (for example `no_stop_loss`, `exceeds_room`, `breached`, `unprotected_exposure`). Cancel and close are not checked.

```ts
await client.configureExecution(accountId, {
    symbols: [{ symbol: "EURUSD", maxVolume: "0.10" }],
})

const result = await client.submitOrder(accountId, {
    clientOrderId: "bot-001",
    symbol: "EURUSD",
    side: "buy",
    type: "market",
    volume: "0.01",
    stopLoss: "1.09000",
})

console.log(result.outcome, result.orderId)
```

Write endpoints require an `Idempotency-Key`. The SDK sets one automatically when you omit it. Reusing a key with different input returns `409 conflict`.

If the broker link drops mid-flight, FiveSocket returns HTTP 202 with `outcome: "commit_unknown"` and a `commandId`. Do not submit a second market order. `submitOrder` polls `getCommand` until the broker confirms a final state (disable with `pollCommitUnknown: false`).

Test on a demo account first.

## Errors

Failed responses throw typed errors with `status`, `code`, `message`, `requestId`, `details`, and `retryAfterSeconds` when the API sends `Retry-After`.

```ts
import { FiveSocket, RateLimitExceededError, FiveSocketError } from "fivesocket"

try {
    await client.getBalance(accountId)
} catch (error) {
    if (error instanceof RateLimitExceededError) {
        console.log("retry after", error.retryAfterSeconds)
    } else if (error instanceof FiveSocketError) {
        console.log(error.code, error.status)
    } else {
        throw error
    }
}
```

## Options

```ts
const client = new FiveSocket({
    apiKey: "mt5_live_...",
    baseUrl: "https://api.fivesocket.com",
    timeoutMs: 30_000,
})
```

## Examples and tests

```bash
npm install
npm test
npm run build
```

See [`examples/`](examples) for runnable scripts covering reads, candles, prop status, backtests, and a guarded order.

## Links

- REST API reference: [docs.fivesocket.com](https://docs.fivesocket.com)
- Product site: [fivesocket.com](https://fivesocket.com)
- Python SDK: [fivesocket/fivesocket-python](https://github.com/fivesocket/fivesocket-python)
- Hosted MT5 MCP server: [fivesocket/mt5-mcp-server](https://github.com/fivesocket/mt5-mcp-server)

## License

MIT. See [LICENSE](LICENSE).
