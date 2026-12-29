import { createFiveSocketError, parseRetryAfterSeconds, type ApiErrorBody } from "./errors.js"
import { apiRoutes, executionApiRoutes } from "./routes.js"
import type {
    AccountExecutionConfiguration,
    AccountLinkRequest,
    AccountList,
    BacktestRequest,
    BacktestRun,
    Balance,
    CandlesObservation,
    CandlesQuery,
    ClosePositionRequest,
    ConfigureAccountExecutionRequest,
    CreateOrderRequest,
    DealsObservation,
    ExecutionCapabilitiesObservation,
    ExecutionCommand,
    ExecutionSymbolsObservation,
    FiveSocketClientOptions,
    HistoryExportObservation,
    HistoryExportQuery,
    HistoryQuery,
    LinkedAccountCreated,
    ModifyOrderRequest,
    ModifyPositionRequest,
    OrdersObservation,
    OrderStatusObservation,
    PositionsObservation,
    PropStatus,
    ServerVerification,
    ServerVerificationRequest,
    Snapshot,
    SymbolListObservation,
    SymbolListQuery,
    SymbolsObservation,
    TradesObservation,
    WorkingOrdersObservation,
} from "./types.js"

const DEFAULT_BASE_URL = "https://api.fivesocket.com"
const DEFAULT_TIMEOUT_MS = 30_000
const SDK_VERSION = "0.1.0"

type QueryValue = string | number | boolean | undefined | null

function buildQuery(params?: Record<string, QueryValue>): string {
    if (!params) {
        return ""
    }
    const search = new URLSearchParams()
    for (const [key, value] of Object.entries(params)) {
        if (value === undefined || value === null) {
            continue
        }
        search.set(key, String(value))
    }
    const encoded = search.toString()
    return encoded ? `?${encoded}` : ""
}

function randomId(prefix: string, length = 16): string {
    const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789"
    const bytes = new Uint8Array(length)
    crypto.getRandomValues(bytes)
    let out = prefix
    for (const byte of bytes) {
        out += alphabet[byte % alphabet.length]
    }
    return out
}

function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => {
        setTimeout(resolve, ms)
    })
}

function extractErrorBody(parsed: unknown): ApiErrorBody | null {
    if (!parsed || typeof parsed !== "object") {
        return null
    }
    const envelope = parsed as { error?: unknown }
    if (!envelope.error || typeof envelope.error !== "object") {
        return null
    }
    const errObj = envelope.error as ApiErrorBody
    if (typeof errObj.code !== "string") {
        return null
    }
    return errObj
}

export class FiveSocket {
    readonly apiKey: string
    readonly baseUrl: string
    readonly timeoutMs: number
    private readonly fetchImpl: typeof fetch
    private readonly userAgent: string

    constructor(options: FiveSocketClientOptions = {}) {
        const apiKey = options.apiKey ?? process.env.FIVESOCKET_KEY
        if (!apiKey) {
            throw new Error("Pass apiKey or set FIVESOCKET_KEY in the environment.")
        }
        this.apiKey = apiKey
        this.baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, "")
        this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS
        this.fetchImpl = options.fetch ?? globalThis.fetch.bind(globalThis)
        this.userAgent = options.userAgent ?? `fivesocket-ts/${SDK_VERSION}`
    }

    private async request<T>(
        method: string,
        path: string,
        options: {
            query?: Record<string, QueryValue>
            body?: unknown
            idempotencyKey?: string
        } = {},
    ): Promise<T> {
        const url = `${this.baseUrl}${path}${buildQuery(options.query)}`
        const headers: Record<string, string> = {
            Authorization: `Bearer ${this.apiKey}`,
            Accept: "application/json",
            "User-Agent": this.userAgent,
        }
        let body: string | undefined
        if (options.body !== undefined) {
            body = JSON.stringify(options.body)
            headers["Content-Type"] = "application/json"
        }
        if (options.idempotencyKey) {
            headers["Idempotency-Key"] = options.idempotencyKey
        }

        const controller = new AbortController()
        const timer = setTimeout(() => controller.abort(), this.timeoutMs)
        let response: Response
        try {
            response = await this.fetchImpl(url, {
                method,
                headers,
                body,
                signal: controller.signal,
            })
        } catch (error) {
            clearTimeout(timer)
            if (error instanceof Error && error.name === "AbortError") {
                throw createFiveSocketError({
                    status: 504,
                    code: "request_timeout",
                    message: `Request timed out after ${this.timeoutMs}ms`,
                })
            }
            throw error
        }
        clearTimeout(timer)

        const raw = await response.text()
        let parsed: unknown = null
        if (raw) {
            try {
                parsed = JSON.parse(raw) as unknown
            } catch {
                parsed = raw
            }
        }

        const errorEnvelope = extractErrorBody(parsed)
        if (errorEnvelope || !response.ok) {
            const retryAfterSeconds = parseRetryAfterSeconds(response.headers.get("Retry-After"))
            let code: string | null = errorEnvelope?.code ?? null
            let message = errorEnvelope?.message
                ?? (typeof parsed === "string" && parsed ? parsed : response.statusText)
            let requestId: string | null = errorEnvelope?.requestId ?? null
            let details: Record<string, unknown> | null = errorEnvelope?.details ?? null

            if (!errorEnvelope && parsed && typeof parsed === "object") {
                const flat = parsed as ApiErrorBody
                if (typeof flat.code === "string") {
                    code = flat.code
                }
                if (typeof flat.message === "string" && flat.message) {
                    message = flat.message
                }
                if (typeof flat.requestId === "string") {
                    requestId = flat.requestId
                }
                if (flat.details && typeof flat.details === "object") {
                    details = flat.details
                }
            }

            throw createFiveSocketError({
                status: response.status,
                code,
                message,
                requestId,
                details,
                retryAfterSeconds,
                body: parsed,
            })
        }

        return parsed as T
    }

    listAccounts(): Promise<AccountList> {
        return this.request("GET", apiRoutes.accounts)
    }

    linkAccount(
        body: AccountLinkRequest,
        options: { idempotencyKey?: string } = {},
    ): Promise<LinkedAccountCreated> {
        return this.request("POST", apiRoutes.accounts, {
            body,
            idempotencyKey: options.idempotencyKey ?? randomId("link-"),
        })
    }

    disableAccount(
        accountId: string,
        options: { idempotencyKey?: string } = {},
    ): Promise<void> {
        return this.request("DELETE", apiRoutes.account(accountId), {
            idempotencyKey: options.idempotencyKey ?? randomId("disable-"),
        })
    }

    verifyServer(body: ServerVerificationRequest): Promise<ServerVerification> {
        return this.request("POST", apiRoutes.serverVerifications, { body })
    }

    getServerVerification(requestId: string): Promise<ServerVerification> {
        return this.request("GET", apiRoutes.serverVerification(requestId))
    }

    getBalance(accountId: string): Promise<Balance> {
        return this.request("GET", apiRoutes.balance(accountId))
    }

    listPositions(accountId: string): Promise<PositionsObservation> {
        return this.request("GET", apiRoutes.positions(accountId))
    }

    getSnapshot(accountId: string): Promise<Snapshot> {
        return this.request("GET", apiRoutes.snapshot(accountId))
    }

    listTrades(accountId: string, query: HistoryQuery = {}): Promise<TradesObservation> {
        return this.request("GET", apiRoutes.trades(accountId), { query })
    }

    listDeals(accountId: string, query: HistoryQuery = {}): Promise<DealsObservation> {
        return this.request("GET", apiRoutes.deals(accountId), { query })
    }

    listOrders(accountId: string, query: HistoryQuery = {}): Promise<OrdersObservation> {
        return this.request("GET", apiRoutes.orders(accountId), { query })
    }

    exportHistory(
        accountId: string,
        query: HistoryExportQuery = {},
    ): Promise<HistoryExportObservation> {
        return this.request("GET", apiRoutes.historyExport(accountId), { query })
    }

    listSymbols(accountId: string, symbols: string[]): Promise<SymbolsObservation> {
        return this.request("GET", apiRoutes.symbols(accountId), {
            query: { symbols: symbols.join(",") },
        })
    }

    searchSymbols(
        accountId: string,
        query: SymbolListQuery = {},
    ): Promise<SymbolListObservation> {
        return this.request("GET", apiRoutes.symbolList(accountId), {
            query: {
                search: query.search,
                limit: query.limit,
                cursor: query.cursor,
            },
        })
    }

    getCandles(accountId: string, query: CandlesQuery): Promise<CandlesObservation> {
        return this.request("GET", apiRoutes.candles(accountId), {
            query: {
                symbol: query.symbol,
                timeframe: query.timeframe,
                count: query.count,
                from: query.from,
                to: query.to,
                limit: query.limit,
            },
        })
    }

    getPropStatus(accountId: string): Promise<PropStatus> {
        return this.request("GET", apiRoutes.propStatus(accountId))
    }

    runBacktest(accountId: string, body: BacktestRequest): Promise<BacktestRun> {
        return this.request("POST", apiRoutes.backtests(accountId), { body })
    }

    getExecutionConfiguration(accountId: string): Promise<AccountExecutionConfiguration> {
        return this.request("GET", executionApiRoutes.configuration(accountId))
    }

    configureExecution(
        accountId: string,
        body: ConfigureAccountExecutionRequest,
        options: { idempotencyKey?: string } = {},
    ): Promise<AccountExecutionConfiguration> {
        return this.request("PUT", executionApiRoutes.configuration(accountId), {
            body,
            idempotencyKey: options.idempotencyKey ?? randomId("exec-cfg-"),
        })
    }

    disableExecution(
        accountId: string,
        options: { idempotencyKey?: string } = {},
    ): Promise<AccountExecutionConfiguration> {
        return this.request("DELETE", executionApiRoutes.configuration(accountId), {
            idempotencyKey: options.idempotencyKey ?? randomId("exec-off-"),
        })
    }

    getExecutionCapabilities(accountId: string): Promise<ExecutionCapabilitiesObservation> {
        return this.request("GET", executionApiRoutes.capabilities(accountId))
    }

    listWorkingOrders(accountId: string): Promise<WorkingOrdersObservation> {
        return this.request("GET", executionApiRoutes.orders(accountId))
    }

    getOrderStatus(accountId: string, orderId: string): Promise<OrderStatusObservation> {
        return this.request("GET", executionApiRoutes.order(accountId, orderId))
    }

    listExecutionSymbols(
        accountId: string,
        symbols?: string[],
    ): Promise<ExecutionSymbolsObservation> {
        return this.request("GET", executionApiRoutes.symbols(accountId), {
            query: symbols && symbols.length > 0
                ? { symbols: symbols.join(",") }
                : undefined,
        })
    }

    getCommand(accountId: string, commandId: string): Promise<ExecutionCommand> {
        return this.request("GET", executionApiRoutes.command(accountId, commandId))
    }

    async submitOrder(
        accountId: string,
        order: CreateOrderRequest,
        options: {
            idempotencyKey?: string
            pollCommitUnknown?: boolean
            pollAttempts?: number
            pollIntervalMs?: number
        } = {},
    ): Promise<ExecutionCommand> {
        const result = await this.request<ExecutionCommand>(
            "POST",
            executionApiRoutes.orders(accountId),
            {
                body: order,
                idempotencyKey: options.idempotencyKey ?? randomId("order-"),
            },
        )
        return this.maybePollCommand(accountId, result, options)
    }

    async modifyOrder(
        accountId: string,
        orderId: string,
        changes: ModifyOrderRequest,
        options: {
            idempotencyKey?: string
            pollCommitUnknown?: boolean
            pollAttempts?: number
            pollIntervalMs?: number
        } = {},
    ): Promise<ExecutionCommand> {
        const result = await this.request<ExecutionCommand>(
            "PATCH",
            executionApiRoutes.order(accountId, orderId),
            {
                body: changes,
                idempotencyKey: options.idempotencyKey ?? randomId("modify-"),
            },
        )
        return this.maybePollCommand(accountId, result, options)
    }

    async cancelOrder(
        accountId: string,
        orderId: string,
        options: {
            idempotencyKey?: string
            pollCommitUnknown?: boolean
            pollAttempts?: number
            pollIntervalMs?: number
        } = {},
    ): Promise<ExecutionCommand> {
        const result = await this.request<ExecutionCommand>(
            "DELETE",
            executionApiRoutes.order(accountId, orderId),
            {
                idempotencyKey: options.idempotencyKey ?? randomId("cancel-"),
            },
        )
        return this.maybePollCommand(accountId, result, options)
    }

    async modifyPosition(
        accountId: string,
        positionId: string,
        changes: ModifyPositionRequest,
        options: {
            idempotencyKey?: string
            pollCommitUnknown?: boolean
            pollAttempts?: number
            pollIntervalMs?: number
        } = {},
    ): Promise<ExecutionCommand> {
        const result = await this.request<ExecutionCommand>(
            "PATCH",
            executionApiRoutes.position(accountId, positionId),
            {
                body: changes,
                idempotencyKey: options.idempotencyKey ?? randomId("pos-mod-"),
            },
        )
        return this.maybePollCommand(accountId, result, options)
    }

    async closePosition(
        accountId: string,
        positionId: string,
        body: ClosePositionRequest,
        options: {
            idempotencyKey?: string
            pollCommitUnknown?: boolean
            pollAttempts?: number
            pollIntervalMs?: number
        } = {},
    ): Promise<ExecutionCommand> {
        const result = await this.request<ExecutionCommand>(
            "POST",
            executionApiRoutes.positionClose(accountId, positionId),
            {
                body,
                idempotencyKey: options.idempotencyKey ?? randomId("close-"),
            },
        )
        return this.maybePollCommand(accountId, result, options)
    }

    private async maybePollCommand(
        accountId: string,
        result: ExecutionCommand,
        options: {
            pollCommitUnknown?: boolean
            pollAttempts?: number
            pollIntervalMs?: number
        },
    ): Promise<ExecutionCommand> {
        const shouldPoll = options.pollCommitUnknown !== false
        if (!shouldPoll || result.outcome !== "commit_unknown" || !result.commandId) {
            return result
        }
        const attempts = options.pollAttempts ?? 8
        const intervalMs = options.pollIntervalMs ?? 1500
        let latest = result
        for (let i = 0; i < attempts; i += 1) {
            await sleep(intervalMs)
            latest = await this.getCommand(accountId, result.commandId)
            if (latest.outcome !== "commit_unknown") {
                return latest
            }
        }
        return latest
    }
}
