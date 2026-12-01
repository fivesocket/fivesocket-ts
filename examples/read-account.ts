import { FiveSocket } from "fivesocket"

const client = new FiveSocket()
const accountId = process.env.FIVESOCKET_ACCOUNT_ID
if (!accountId) {
    throw new Error("Set FIVESOCKET_ACCOUNT_ID")
}

console.log("Balance:")
console.log(await client.getBalance(accountId))

console.log("\nOpen positions:")
console.log(await client.listPositions(accountId))

console.log("\nSnapshot:")
console.log(await client.getSnapshot(accountId))
