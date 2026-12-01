export { FiveSocket } from "./client.js"
export {
    AccountWarmingError,
    CapacityExhaustedError,
    ConflictError,
    createFiveSocketError,
    CursorExpiredError,
    FiveSocketError,
    HistoryUnsettledError,
    InsufficientScopeError,
    InvalidApiKeyError,
    parseRetryAfterSeconds,
    RateLimitExceededError,
    ReadOnlyCredentialsError,
    RequestTimeoutError,
    SubscriptionRequiredError,
    SymbolNotFoundError,
} from "./errors.js"
export type { ApiErrorBody, ApiErrorCode, FiveSocketErrorInit } from "./errors.js"
export { apiRoutes, executionApiRoutes } from "./routes.js"
export type * from "./types.js"

export const VERSION = "0.1.0"
