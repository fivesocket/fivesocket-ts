import { afterEach, describe, expect, it, vi } from "vitest"
import {
    AccountWarmingError,
    FiveSocket,
    FiveSocketError,
    RateLimitExceededError,
    ReadOnlyCredentialsError,
} from "../src/index.js"

type FetchCall = {
    url: string
    init: RequestInit
}

function jsonResponse(body: unknown, init: ResponseInit = {}): Response {
    const headers = new Headers(init.headers)
    if (!headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json")
    }
    return new Response(JSON.stringify(body), {
        status: init.status ?? 200,
        statusText: init.statusText ?? "OK",
        headers,
    })
}

function captureFetch(handler: (call: FetchCall, index: number) => Response | Promise<Response>) {
    const calls: FetchCall[] = []
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === "string"
            ? input
            : input instanceof URL
                ? input.toString()
                : input.url
        const call = { url, init: init ?? {} }
        calls.push(call)
        return handler(call, calls.length - 1)
    })
    return { fetchMock, calls }
}

afterEach(() => {
    vi.unstubAllEnvs()
    vi.useRealTimers()
})

describe("FiveSocket construction", () => {
    it("requires an api key", () => {
        vi.stubEnv("FIVESOCKET_KEY", "")
        expect(() => new FiveSocket()).toThrow(/Pass apiKey or set FIVESOCKET_KEY/)
    })

    it("reads FIVESOCKET_KEY from the environment", () => {
        vi.stubEnv("FIVESOCKET_KEY", "mt5_live_env")
        const { fetchMock } = captureFetch(() => jsonResponse({ data: [] }))
        const client = new FiveSocket({ fetch: fetchMock as unknown as typeof fetch })
        expect(client.apiKey).toBe("mt5_live_env")
    })
})

describe("read methods", () => {
    it("listAccounts sends bearer auth", async () => {
        const { fetchMock, calls } = captureFetch(() => jsonResponse({ data: [] }))
        const client = new FiveSocket({
            apiKey: "mt5_live_test",
            fetch: fetchMock as unknown as typeof fetch,
        })
        const result = await client.listAccounts()
        expect(result).toEqual({ data: [] })
        expect(calls[0]?.url).toBe("https://api.fivesocket.com/v1/accounts")
        expect(calls[0]?.init.method).toBe("GET")
        const headers = new Headers(calls[0]?.init.headers)
        expect(headers.get("Authorization")).toBe("Bearer mt5_live_test")
    })

    it("getBalance hits the balance route", async () => {
        const { fetchMock, calls } = captureFetch(() => jsonResponse({
            accountId: "acc_1",
            balance: "1000.00",
            equity: "1000.00",
            currency: "USD",
        }))
        const client = new FiveSocket({
            apiKey: "k",
            fetch: fetchMock as unknown as typeof fetch,
        })
        await client.getBalance("acc_1")
        expect(calls[0]?.url).toBe("https://api.fivesocket.com/v1/accounts/acc_1/balance")
    })

    it("listPositions hits the positions route", async () => {
        const { fetchMock, calls } = captureFetch(() => jsonResponse({
            accountId: "acc_1",
            positions: [],
            serverClockOffsetSeconds: 0,
        }))
        const client = new FiveSocket({
            apiKey: "k",
            fetch: fetchMock as unknown as typeof fetch,
        })
        await client.listPositions("acc_1")
        expect(calls[0]?.url).toContain("/positions")
    })

    it("getSnapshot hits the snapshot route", async () => {
        const { fetchMock, calls } = captureFetch(() => jsonResponse({ accountId: "acc_1" }))
        const client = new FiveSocket({
            apiKey: "k",
            fetch: fetchMock as unknown as typeof fetch,
        })
        await client.getSnapshot("acc_1")
        expect(calls[0]?.url).toContain("/snapshot")
    })

    it("listTrades builds history query params", async () => {
        const { fetchMock, calls } = captureFetch(() => jsonResponse({
            data: [],
            nextCursor: null,
            historySynced: true,
        }))
        const client = new FiveSocket({
            apiKey: "k",
            fetch: fetchMock as unknown as typeof fetch,
        })
        await client.listTrades("acc_1", {
            from: "2026-01-01T00:00:00Z",
            to: "2026-01-31T00:00:00Z",
            limit: 50,
            requireSynced: true,
        })
        const url = new URL(calls[0]!.url)
        expect(url.pathname).toBe("/v1/accounts/acc_1/trades")
        expect(url.searchParams.get("from")).toBe("2026-01-01T00:00:00Z")
        expect(url.searchParams.get("to")).toBe("2026-01-31T00:00:00Z")
        expect(url.searchParams.get("limit")).toBe("50")
        expect(url.searchParams.get("requireSynced")).toBe("true")
    })

    it("listDeals and listOrders hit their routes", async () => {
        const { fetchMock, calls } = captureFetch(() => jsonResponse({
            data: [],
            nextCursor: null,
            historySynced: false,
        }))
        const client = new FiveSocket({
            apiKey: "k",
            fetch: fetchMock as unknown as typeof fetch,
        })
        await client.listDeals("acc_1", { to: "2026-01-31T00:00:00Z" })
        await client.listOrders("acc_1", { cursor: "abc" })
        expect(calls[0]?.url).toContain("/deals")
        expect(calls[1]?.url).toContain("/orders?cursor=abc")
    })

    it("exportHistory supports dataset and exportToken", async () => {
        const { fetchMock, calls } = captureFetch(() => jsonResponse({
            data: [],
            nextCursor: null,
            historySynced: true,
        }))
        const client = new FiveSocket({
            apiKey: "k",
            fetch: fetchMock as unknown as typeof fetch,
        })
        await client.exportHistory("acc_1", {
            dataset: "orders",
            exportToken: "tok",
            limit: 100,
        })
        const url = new URL(calls[0]!.url)
        expect(url.pathname).toBe("/v1/accounts/acc_1/history/export")
        expect(url.searchParams.get("dataset")).toBe("orders")
        expect(url.searchParams.get("exportToken")).toBe("tok")
    })

    it("listSymbols joins symbol names and preserves suggestions", async () => {
        const { fetchMock, calls } = captureFetch(() => jsonResponse({
            data: [],
            missing: ["XAUUSD"],
            suggestions: { XAUUSD: ["XAUUSDm"] },
        }))
        const client = new FiveSocket({
            apiKey: "k",
            fetch: fetchMock as unknown as typeof fetch,
        })
        const result = await client.listSymbols("acc_1", ["EURUSD", "XAUUSD"])
        expect(calls[0]?.url).toContain("symbols=EURUSD%2CXAUUSD")
        expect(result.suggestions).toEqual({ XAUUSD: ["XAUUSDm"] })
    })

    it("searchSymbols lists and searches account symbols", async () => {
        const { fetchMock, calls } = captureFetch(() => jsonResponse({
            accountId: "acc_1",
            login: "12345",
            server: "Broker-Demo",
            observedAt: "2026-12-28T12:00:00.000Z",
            latencyMs: 5,
            data: [{ symbol: "XAUUSDm", description: "Gold vs US Dollar", path: "Metals\\XAUUSDm", tradable: true, tradeMode: 4 }],
            total: 1,
            nextCursor: null,
        }))
        const client = new FiveSocket({
            apiKey: "k",
            fetch: fetchMock as unknown as typeof fetch,
        })
        const result = await client.searchSymbols("acc_1", { search: "gold", limit: 10, cursor: "cur_1" })
        const url = new URL(calls[0]!.url)
        expect(url.pathname).toBe("/v1/accounts/acc_1/symbols/list")
        expect(url.searchParams.get("search")).toBe("gold")
        expect(url.searchParams.get("limit")).toBe("10")
        expect(url.searchParams.get("cursor")).toBe("cur_1")
        expect(result.total).toBe(1)
        expect(result.data[0]?.symbol).toBe("XAUUSDm")
    })

    it("getCandles builds candle query", async () => {
        const { fetchMock, calls } = captureFetch(() => jsonResponse({
            symbol: "EURUSD",
            timeframe: "H1",
            data: [{ open: "1.1000" }],
            nextTo: null,
            serverClockOffsetSeconds: 0,
        }))
        const client = new FiveSocket({
            apiKey: "k",
            fetch: fetchMock as unknown as typeof fetch,
        })
        const result = await client.getCandles("acc_1", {
            symbol: "EURUSD",
            timeframe: "H1",
            count: 100,
        })
        expect(result.data[0]?.open).toBe("1.1000")
        const url = new URL(calls[0]!.url)
        expect(url.searchParams.get("symbol")).toBe("EURUSD")
        expect(url.searchParams.get("timeframe")).toBe("H1")
        expect(url.searchParams.get("count")).toBe("100")
    })

    it("getPropStatus hits prop-status", async () => {
        const { fetchMock, calls } = captureFetch(() => jsonResponse({
            accountId: "acc_1",
            calculated: { roomLeftToday: 900 },
        }))
        const client = new FiveSocket({
            apiKey: "k",
            fetch: fetchMock as unknown as typeof fetch,
        })
        await client.getPropStatus("acc_1")
        expect(calls[0]?.url).toContain("/prop-status")
    })

    it("runBacktest posts the rule body", async () => {
        const { fetchMock, calls } = captureFetch(() => jsonResponse({
            accountId: "acc_1",
            calculated: { metrics: { trades: 0 } },
        }))
        const client = new FiveSocket({
            apiKey: "k",
            fetch: fetchMock as unknown as typeof fetch,
        })
        const body = {
            rule: {
                symbol: "EURUSD",
                timeframe: "H1" as const,
                from: "2026-01-01T00:00:00Z",
                to: "2026-02-01T00:00:00Z",
                entries: [{
                    side: "long" as const,
                    when: {
                        kind: "crossesAbove" as const,
                        left: { kind: "sma" as const, period: 20 },
                        right: { kind: "sma" as const, period: 50 },
                    },
                }],
                stop: { kind: "atr" as const, period: 14, multiple: 1.5 },
                risk: { kind: "percentOfBalance" as const, value: 1 },
                initialBalance: 10000,
            },
            includeTrades: true,
        }
        await client.runBacktest("acc_1", body)
        expect(calls[0]?.init.method).toBe("POST")
        expect(calls[0]?.url).toContain("/backtests")
        expect(JSON.parse(String(calls[0]?.init.body))).toEqual(body)
    })

    it("verifyServer and getServerVerification hit verification routes", async () => {
        const { fetchMock, calls } = captureFetch(() => jsonResponse({
            server: "ICMarkets-Demo",
            status: "resolved",
        }))
        const client = new FiveSocket({
            apiKey: "k",
            fetch: fetchMock as unknown as typeof fetch,
        })
        await client.verifyServer({ server: "ICMarkets-Demo" })
        await client.getServerVerification("req_1")
        expect(calls[0]?.init.method).toBe("POST")
        expect(calls[0]?.url).toContain("/v1/server-verifications")
        expect(calls[1]?.url).toContain("/v1/server-verifications/req_1")
    })
})

describe("account write methods", () => {
    it("linkAccount sends Idempotency-Key", async () => {
        const { fetchMock, calls } = captureFetch(() => jsonResponse({
            id: "acc_1",
            status: "active",
            readOnly: false,
        }))
        const client = new FiveSocket({
            apiKey: "k",
            fetch: fetchMock as unknown as typeof fetch,
        })
        await client.linkAccount(
            { login: "123", password: "secret", server: "Broker-Demo" },
            { idempotencyKey: "idem-link-1" },
        )
        const headers = new Headers(calls[0]?.init.headers)
        expect(headers.get("Idempotency-Key")).toBe("idem-link-1")
        expect(calls[0]?.init.method).toBe("POST")
    })

    it("disableAccount sends DELETE with Idempotency-Key", async () => {
        const { fetchMock, calls } = captureFetch(() => jsonResponse(null))
        const client = new FiveSocket({
            apiKey: "k",
            fetch: fetchMock as unknown as typeof fetch,
        })
        await client.disableAccount("acc_1", { idempotencyKey: "idem-off" })
        expect(calls[0]?.init.method).toBe("DELETE")
        expect(new Headers(calls[0]?.init.headers).get("Idempotency-Key")).toBe("idem-off")
    })
})

describe("execution methods", () => {
    it("configureExecution and disableExecution send Idempotency-Key", async () => {
        const { fetchMock, calls } = captureFetch(() => jsonResponse({
            accountId: "acc_1",
            status: "enabled",
            symbols: [{ symbol: "EURUSD", maxVolume: "1.00" }],
            updatedAt: "2026-01-01T00:00:00Z",
        }))
        const client = new FiveSocket({
            apiKey: "k",
            fetch: fetchMock as unknown as typeof fetch,
        })
        await client.configureExecution(
            "acc_1",
            { symbols: [{ symbol: "EURUSD", maxVolume: "1.00" }] },
            { idempotencyKey: "cfg-1" },
        )
        await client.disableExecution("acc_1", { idempotencyKey: "off-1" })
        expect(calls[0]?.init.method).toBe("PUT")
        expect(new Headers(calls[0]?.init.headers).get("Idempotency-Key")).toBe("cfg-1")
        expect(calls[1]?.init.method).toBe("DELETE")
        expect(new Headers(calls[1]?.init.headers).get("Idempotency-Key")).toBe("off-1")
    })

    it("reads execution configuration, capabilities, working orders, symbols, order status", async () => {
        const { fetchMock, calls } = captureFetch(() => jsonResponse({ ok: true }))
        const client = new FiveSocket({
            apiKey: "k",
            fetch: fetchMock as unknown as typeof fetch,
        })
        await client.getExecutionConfiguration("acc_1")
        await client.getExecutionCapabilities("acc_1")
        await client.listWorkingOrders("acc_1")
        await client.getOrderStatus("acc_1", "1001")
        await client.listExecutionSymbols("acc_1", ["EURUSD"])
        await client.getCommand("acc_1", "cmd_1")
        expect(calls.map((c) => new URL(c.url).pathname)).toEqual([
            "/v1/accounts/acc_1/execution",
            "/v1/accounts/acc_1/execution/capabilities",
            "/v1/accounts/acc_1/execution/orders",
            "/v1/accounts/acc_1/execution/orders/1001",
            "/v1/accounts/acc_1/execution/symbols",
            "/v1/accounts/acc_1/execution/commands/cmd_1",
        ])
    })

    it("submitOrder sends Idempotency-Key and polls commit_unknown", async () => {
        vi.useFakeTimers()
        const { fetchMock, calls } = captureFetch((_call, index) => {
            if (index === 0) {
                return jsonResponse({
                    outcome: "commit_unknown",
                    commandId: "cmd_99",
                    status: "unknown",
                })
            }
            return jsonResponse({
                outcome: "accepted",
                commandId: "cmd_99",
                status: "filled",
            })
        })
        const client = new FiveSocket({
            apiKey: "k",
            fetch: fetchMock as unknown as typeof fetch,
        })
        const pending = client.submitOrder(
            "acc_1",
            {
                clientOrderId: "ts-order-1",
                symbol: "EURUSD",
                side: "buy",
                type: "market",
                volume: "0.01",
                stopLoss: "1.09000",
            },
            { idempotencyKey: "idem-order-1", pollIntervalMs: 10 },
        )
        await vi.advanceTimersByTimeAsync(10)
        const result = await pending
        expect(result.outcome).toBe("accepted")
        expect(calls[0]?.init.method).toBe("POST")
        expect(new Headers(calls[0]?.init.headers).get("Idempotency-Key")).toBe("idem-order-1")
        expect(JSON.parse(String(calls[0]?.init.body)).clientOrderId).toBe("ts-order-1")
        expect(calls[1]?.url).toContain("/execution/commands/cmd_99")
    })

    it("modifyOrder, cancelOrder, modifyPosition, closePosition send Idempotency-Key", async () => {
        const { fetchMock, calls } = captureFetch(() => jsonResponse({
            outcome: "accepted",
            status: "modified",
            commandId: "cmd_1",
        }))
        const client = new FiveSocket({
            apiKey: "k",
            fetch: fetchMock as unknown as typeof fetch,
        })
        await client.modifyOrder(
            "acc_1",
            "1001",
            { stopLoss: "1.09100" },
            { idempotencyKey: "mod-1", pollCommitUnknown: false },
        )
        await client.cancelOrder("acc_1", "1001", {
            idempotencyKey: "cancel-1",
            pollCommitUnknown: false,
        })
        await client.modifyPosition(
            "acc_1",
            "2001",
            { takeProfit: "1.12000" },
            { idempotencyKey: "pos-1", pollCommitUnknown: false },
        )
        await client.closePosition(
            "acc_1",
            "2001",
            { clientOrderId: "close-1", volume: "0.01" },
            { idempotencyKey: "close-1", pollCommitUnknown: false },
        )
        expect(calls.map((c) => c.init.method)).toEqual(["PATCH", "DELETE", "PATCH", "POST"])
        expect(calls.map((c) => new Headers(c.init.headers).get("Idempotency-Key"))).toEqual([
            "mod-1",
            "cancel-1",
            "pos-1",
            "close-1",
        ])
    })

    it("submitOrder can skip polling", async () => {
        const { fetchMock, calls } = captureFetch(() => jsonResponse({
            outcome: "commit_unknown",
            commandId: "cmd_77",
            status: "unknown",
        }))
        const client = new FiveSocket({
            apiKey: "k",
            fetch: fetchMock as unknown as typeof fetch,
        })
        const result = await client.submitOrder(
            "acc_1",
            {
                clientOrderId: "ts-order-2",
                symbol: "EURUSD",
                side: "buy",
                type: "market",
                volume: "0.01",
            },
            { pollCommitUnknown: false },
        )
        expect(result.outcome).toBe("commit_unknown")
        expect(calls).toHaveLength(1)
    })
})

describe("errors", () => {
    it("maps rate_limit_exceeded and Retry-After", async () => {
        const { fetchMock } = captureFetch(() => jsonResponse(
            {
                error: {
                    code: "rate_limit_exceeded",
                    message: "Too many requests",
                    requestId: "req_rate",
                },
            },
            {
                status: 429,
                statusText: "Too Many Requests",
                headers: { "Retry-After": "12" },
            },
        ))
        const client = new FiveSocket({
            apiKey: "k",
            fetch: fetchMock as unknown as typeof fetch,
        })
        await expect(client.listAccounts()).rejects.toSatisfy((error: unknown) => {
            expect(error).toBeInstanceOf(RateLimitExceededError)
            const err = error as RateLimitExceededError
            expect(err.status).toBe(429)
            expect(err.code).toBe("rate_limit_exceeded")
            expect(err.retryAfterSeconds).toBe(12)
            expect(err.requestId).toBe("req_rate")
            return true
        })
    })

    it("maps account_warming and read_only_credentials", async () => {
        const responses = [
            jsonResponse(
                { error: { code: "account_warming", message: "Warming", requestId: "w1" } },
                { status: 202, headers: { "Retry-After": "3" } },
            ),
            jsonResponse(
                {
                    error: {
                        code: "read_only_credentials",
                        message: "Investor password",
                        requestId: "r1",
                    },
                },
                { status: 403 },
            ),
        ]
        const { fetchMock } = captureFetch((_call, index) => responses[index]!)
        const client = new FiveSocket({
            apiKey: "k",
            fetch: fetchMock as unknown as typeof fetch,
        })
        await expect(client.getBalance("acc_1")).rejects.toBeInstanceOf(AccountWarmingError)
        await expect(client.submitOrder(
            "acc_1",
            {
                clientOrderId: "x",
                symbol: "EURUSD",
                side: "buy",
                type: "market",
                volume: "0.01",
            },
            { pollCommitUnknown: false },
        )).rejects.toBeInstanceOf(ReadOnlyCredentialsError)
    })

    it("falls back to FiveSocketError for unknown codes", async () => {
        const { fetchMock } = captureFetch(() => jsonResponse(
            { error: { code: "prop_program_not_set", message: "Set a program" } },
            { status: 409 },
        ))
        const client = new FiveSocket({
            apiKey: "k",
            fetch: fetchMock as unknown as typeof fetch,
        })
        await expect(client.getPropStatus("acc_1")).rejects.toSatisfy((error: unknown) => {
            expect(error).toBeInstanceOf(FiveSocketError)
            expect((error as FiveSocketError).code).toBe("prop_program_not_set")
            expect((error as FiveSocketError).status).toBe(409)
            return true
        })
    })

    it("uses a custom baseUrl", async () => {
        const { fetchMock, calls } = captureFetch(() => jsonResponse({ data: [] }))
        const client = new FiveSocket({
            apiKey: "k",
            baseUrl: "https://example.test/",
            fetch: fetchMock as unknown as typeof fetch,
        })
        await client.listAccounts()
        expect(calls[0]?.url).toBe("https://example.test/v1/accounts")
    })
})
