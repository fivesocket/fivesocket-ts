import { FiveSocket } from "fivesocket"

const client = new FiveSocket()
const accountId = process.env.FIVESOCKET_ACCOUNT_ID
if (!accountId) {
    throw new Error("Set FIVESOCKET_ACCOUNT_ID")
}

const candles = await client.getCandles(accountId, {
    symbol: process.env.FIVESOCKET_SYMBOL ?? "EURUSD",
    timeframe: "H1",
    count: 100,
})

console.log(`bars=${candles.data.length} nextTo=${candles.nextTo}`)
console.log(candles.data.at(-1))
