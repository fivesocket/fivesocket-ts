import { FiveSocket } from "fivesocket"

const client = new FiveSocket()
const accountId = process.env.FIVESOCKET_ACCOUNT_ID
if (!accountId) {
    throw new Error("Set FIVESOCKET_ACCOUNT_ID")
}

const run = await client.runBacktest(accountId, {
    rule: {
        symbol: process.env.FIVESOCKET_SYMBOL ?? "EURUSD",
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
if (run.propOverlay) {
    console.log("propOverlay verdict:", run.propOverlay.verdict)
}
