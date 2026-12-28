export const apiRoutes = {
    health: "/health",
    readiness: "/ready",
    serverVerifications: "/v1/server-verifications",
    serverVerification: (requestId: string) => `/v1/server-verifications/${requestId}`,
    accounts: "/v1/accounts",
    account: (accountId: string) => `/v1/accounts/${accountId}`,
    balance: (accountId: string) => `/v1/accounts/${accountId}/balance`,
    positions: (accountId: string) => `/v1/accounts/${accountId}/positions`,
    trades: (accountId: string) => `/v1/accounts/${accountId}/trades`,
    deals: (accountId: string) => `/v1/accounts/${accountId}/deals`,
    orders: (accountId: string) => `/v1/accounts/${accountId}/orders`,
    historyExport: (accountId: string) => `/v1/accounts/${accountId}/history/export`,
    candles: (accountId: string) => `/v1/accounts/${accountId}/candles`,
    symbols: (accountId: string) => `/v1/accounts/${accountId}/symbols`,
    symbolList: (accountId: string) => `/v1/accounts/${accountId}/symbols/list`,
    snapshot: (accountId: string) => `/v1/accounts/${accountId}/snapshot`,
    propStatus: (accountId: string) => `/v1/accounts/${accountId}/prop-status`,
    backtests: (accountId: string) => `/v1/accounts/${accountId}/backtests`,
} as const

export const executionApiRoutes = {
    configuration: (accountId: string) => `/v1/accounts/${accountId}/execution`,
    capabilities: (accountId: string) => `/v1/accounts/${accountId}/execution/capabilities`,
    position: (accountId: string, positionId: string) => (
        `/v1/accounts/${accountId}/execution/positions/${positionId}`
    ),
    positionClose: (accountId: string, positionId: string) => (
        `/v1/accounts/${accountId}/execution/positions/${positionId}/close`
    ),
    orders: (accountId: string) => `/v1/accounts/${accountId}/execution/orders`,
    order: (accountId: string, orderId: string) => (
        `/v1/accounts/${accountId}/execution/orders/${orderId}`
    ),
    symbols: (accountId: string) => `/v1/accounts/${accountId}/execution/symbols`,
    command: (accountId: string, commandId: string) => (
        `/v1/accounts/${accountId}/execution/commands/${commandId}`
    ),
} as const
