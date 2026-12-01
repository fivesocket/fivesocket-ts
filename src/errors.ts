export type ApiErrorCode =
    | "invalid_request"
    | "invalid_api_key"
    | "insufficient_scope"
    | "subscription_required"
    | "trial_required"
    | "account_link_required"
    | "account_not_found"
    | "account_disabled"
    | "account_slot_limit"
    | "trial_account_already_used"
    | "execution_disabled"
    | "execution_policy_violation"
    | "prop_program_not_set"
    | "prop_rule_would_breach"
    | "prop_guard_unavailable"
    | "order_not_found"
    | "position_not_found"
    | "commit_unknown"
    | "trade_rejected"
    | "server_not_found"
    | "broker_unreachable"
    | "credentials_rejected"
    | "read_only_credentials"
    | "account_warming"
    | "capacity_exhausted"
    | "rate_limit_exceeded"
    | "request_timeout"
    | "terminal_unhealthy"
    | "conflict"
    | "cursor_expired"
    | "history_unsettled"
    | "history_offset_unavailable"
    | "candle_history_unavailable"
    | "symbol_not_found"
    | "insufficient_history"
    | "backtest_unsupported"
    | "control_plane_unavailable"
    | "internal_error"

export type ApiErrorBody = {
    code: ApiErrorCode | string
    message: string
    requestId?: string
    billingUrl?: string
    details?: Record<string, unknown>
}

export type FiveSocketErrorInit = {
    status: number
    code: string | null
    message: string
    requestId?: string | null
    details?: Record<string, unknown> | null
    retryAfterSeconds?: number | null
    body?: unknown
}

export class FiveSocketError extends Error {
    readonly status: number
    readonly code: string | null
    readonly requestId: string | null
    readonly details: Record<string, unknown> | null
    readonly retryAfterSeconds: number | null
    readonly body: unknown

    constructor(init: FiveSocketErrorInit) {
        super(`HTTP ${init.status} (${init.code ?? "error"}): ${init.message}`)
        this.name = "FiveSocketError"
        this.status = init.status
        this.code = init.code
        this.requestId = init.requestId ?? null
        this.details = init.details ?? null
        this.retryAfterSeconds = init.retryAfterSeconds ?? null
        this.body = init.body ?? null
    }
}

export class InvalidApiKeyError extends FiveSocketError {
    constructor(init: FiveSocketErrorInit) {
        super(init)
        this.name = "InvalidApiKeyError"
    }
}

export class InsufficientScopeError extends FiveSocketError {
    constructor(init: FiveSocketErrorInit) {
        super(init)
        this.name = "InsufficientScopeError"
    }
}

export class SubscriptionRequiredError extends FiveSocketError {
    constructor(init: FiveSocketErrorInit) {
        super(init)
        this.name = "SubscriptionRequiredError"
    }
}

export class RateLimitExceededError extends FiveSocketError {
    constructor(init: FiveSocketErrorInit) {
        super(init)
        this.name = "RateLimitExceededError"
    }
}

export class AccountWarmingError extends FiveSocketError {
    constructor(init: FiveSocketErrorInit) {
        super(init)
        this.name = "AccountWarmingError"
    }
}

export class HistoryUnsettledError extends FiveSocketError {
    constructor(init: FiveSocketErrorInit) {
        super(init)
        this.name = "HistoryUnsettledError"
    }
}

export class CursorExpiredError extends FiveSocketError {
    constructor(init: FiveSocketErrorInit) {
        super(init)
        this.name = "CursorExpiredError"
    }
}

export class ConflictError extends FiveSocketError {
    constructor(init: FiveSocketErrorInit) {
        super(init)
        this.name = "ConflictError"
    }
}

export class ReadOnlyCredentialsError extends FiveSocketError {
    constructor(init: FiveSocketErrorInit) {
        super(init)
        this.name = "ReadOnlyCredentialsError"
    }
}

export class RequestTimeoutError extends FiveSocketError {
    constructor(init: FiveSocketErrorInit) {
        super(init)
        this.name = "RequestTimeoutError"
    }
}

export class CapacityExhaustedError extends FiveSocketError {
    constructor(init: FiveSocketErrorInit) {
        super(init)
        this.name = "CapacityExhaustedError"
    }
}

export class SymbolNotFoundError extends FiveSocketError {
    constructor(init: FiveSocketErrorInit) {
        super(init)
        this.name = "SymbolNotFoundError"
    }
}

const errorConstructors: Record<string, new (init: FiveSocketErrorInit) => FiveSocketError> = {
    invalid_api_key: InvalidApiKeyError,
    insufficient_scope: InsufficientScopeError,
    subscription_required: SubscriptionRequiredError,
    rate_limit_exceeded: RateLimitExceededError,
    account_warming: AccountWarmingError,
    history_unsettled: HistoryUnsettledError,
    cursor_expired: CursorExpiredError,
    conflict: ConflictError,
    read_only_credentials: ReadOnlyCredentialsError,
    request_timeout: RequestTimeoutError,
    capacity_exhausted: CapacityExhaustedError,
    symbol_not_found: SymbolNotFoundError,
}

export function createFiveSocketError(init: FiveSocketErrorInit): FiveSocketError {
    const Constructor = init.code ? errorConstructors[init.code] : undefined
    return Constructor ? new Constructor(init) : new FiveSocketError(init)
}

export function parseRetryAfterSeconds(header: string | null): number | null {
    if (!header) {
        return null
    }
    const trimmed = header.trim()
    if (/^\d+$/.test(trimmed)) {
        return Number(trimmed)
    }
    const dateMs = Date.parse(trimmed)
    if (!Number.isFinite(dateMs)) {
        return null
    }
    return Math.max(0, Math.ceil((dateMs - Date.now()) / 1000))
}
