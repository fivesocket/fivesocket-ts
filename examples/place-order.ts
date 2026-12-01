import { FiveSocket } from "fivesocket"

const client = new FiveSocket()
const accountId = process.env.FIVESOCKET_ACCOUNT_ID
if (!accountId) {
    throw new Error("Set FIVESOCKET_ACCOUNT_ID")
}

if (process.env.FIVESOCKET_ALLOW_LIVE_ORDER !== "1") {
    throw new Error(
        "Refusing to place an order. Set FIVESOCKET_ALLOW_LIVE_ORDER=1 after reviewing trading:execute scope, maxVolume caps, prop-firm order guard refusals, and investor-password read-only behavior.",
    )
}

const symbol = process.env.FIVESOCKET_SYMBOL ?? "EURUSD"
const stopLoss = process.env.FIVESOCKET_STOP_LOSS
if (!stopLoss) {
    throw new Error("Set FIVESOCKET_STOP_LOSS. Prop accounts refuse orders without a stop loss.")
}

const result = await client.submitOrder(accountId, {
    clientOrderId: `ex-${Date.now()}`,
    symbol,
    side: "buy",
    type: "market",
    volume: process.env.FIVESOCKET_VOLUME ?? "0.01",
    stopLoss,
})

console.log(result)
