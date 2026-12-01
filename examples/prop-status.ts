import { FiveSocket } from "fivesocket"

const client = new FiveSocket()
const accountId = process.env.FIVESOCKET_ACCOUNT_ID
if (!accountId) {
    throw new Error("Set FIVESOCKET_ACCOUNT_ID")
}

const status = await client.getPropStatus(accountId)
console.log({
    firm: status.program.preset.firmName,
    program: status.program.preset.programName,
    state: status.calculated.state,
    roomLeftToday: status.calculated.roomLeftToday,
    bindingRule: status.calculated.bindingRule,
})
