export type ApiKeyScope =
    | "servers:verify"
    | "accounts:read"
    | "accounts:write"
    | "data:read"
    | "trading:execute"

export type AccountObservation = {
    accountId: string
    login: string
    server: string
    observedAt: string
    latencyMs: number
}

export type LinkedAccount = {
    id: string
    login: string
    server: string
    status: "pending" | "active" | "invalid" | "disabled"
    readOnly: boolean
    createdAt: string
}

export type LinkedAccountCreated = LinkedAccount & {
    verified?: {
        balance: string
        equity: string
        currency: string
    }
}

export type AccountList = {
    data: LinkedAccount[]
}

export type AccountLinkRequest = {
    login: string
    password: string
    server: string
}

export type ServerVerificationRequest = {
    server: string
}

export type ServerVerification = {
    server: string
    status: "resolved" | "not_found"
    terminalBuild: string | null
    region: string
    workerImageDigest: string
    observedAt: string
    latencyMs: number
    suggestions?: string[]
}

export type Balance = AccountObservation & {
    balance: string
    equity: string
    currency: string
    credit: string
    margin: string
    marginFree: string
    profit: string
    leverage: string
    name: string
    company: string
}

export type Position = {
    id: string
    identifier?: string
    symbol: string
    side: "buy" | "sell"
    volume: string
    openPrice: string
    currentPrice: string
    profit: string
    openedAt: string
    stopLoss?: string
    takeProfit?: string
    swap: string
    commission?: string
    magic: string
    comment?: string
}

export type PositionsObservation = AccountObservation & {
    positions: Position[]
    serverClockOffsetSeconds: number | null
    serverClockOffsetSource?: "derived" | null
}

export type DealEntry = "in" | "out" | "inout" | "out_by" | "other"
export type DealReason =
    | "client"
    | "mobile"
    | "web"
    | "expert"
    | "sl"
    | "tp"
    | "so"
    | "rollover"
    | "vmargin"
    | "split"
    | "other"

export type OrderReason =
    | "client"
    | "mobile"
    | "web"
    | "expert"
    | "sl"
    | "tp"
    | "so"
    | "other"

export type Trade = {
    id: string
    orderId: string
    positionId: string
    symbol: string
    side: "buy" | "sell"
    volume: string
    closePrice: string
    profit: string
    commission: string
    swap: string
    fee: string
    magic: string
    entry: DealEntry
    rawEntry: number
    reason: DealReason
    rawReason: number
    closedAt: string
}

export type HistoryState = "converged" | "unsettled"

export type HistoryObservationFields = {
    historySynced: boolean
    historyState?: HistoryState
    settledThrough?: string
    serverClockOffsetSeconds: number | null
    serverClockOffsetSource?: "derived" | "inherited" | null
}

export type TradesObservation = AccountObservation & HistoryObservationFields & {
    data: Trade[]
    nextCursor: string | null
}

export type DealType =
    | "buy"
    | "sell"
    | "balance"
    | "credit"
    | "charge"
    | "correction"
    | "bonus"
    | "commission"
    | "commission_daily"
    | "commission_monthly"
    | "agent_daily"
    | "agent_monthly"
    | "interest"
    | "buy_canceled"
    | "sell_canceled"
    | "dividend"
    | "dividend_franked"
    | "tax"
    | "other"

export type Deal = {
    id: string
    orderId: string
    positionId: string
    symbol: string
    type: DealType
    rawType: number
    entry: DealEntry
    rawEntry: number
    volume: string
    price: string
    profit: string
    commission: string
    swap: string
    fee: string
    magic: string
    reason: DealReason
    rawReason: number
    comment?: string
    time: string
}

export type DealsObservation = AccountObservation & HistoryObservationFields & {
    data: Deal[]
    nextCursor: string | null
}

export type HistoricalOrderType =
    | "buy"
    | "sell"
    | "buy_limit"
    | "sell_limit"
    | "buy_stop"
    | "sell_stop"
    | "buy_stop_limit"
    | "sell_stop_limit"
    | "close_by"
    | "other"

export type HistoricalOrderState =
    | "started"
    | "placed"
    | "canceled"
    | "partial"
    | "filled"
    | "rejected"
    | "expired"
    | "request_add"
    | "request_modify"
    | "request_cancel"
    | "other"

export type HistoricalOrder = {
    id: string
    positionId: string
    symbol: string
    type: HistoricalOrderType
    rawType: number
    state: HistoricalOrderState
    rawState: number
    volumeInitial: string
    volumeCurrent: string
    priceOpen: string
    stopLimitPrice?: string
    stopLoss?: string
    takeProfit?: string
    setupAt: string
    doneAt?: string
    magic: string
    reason: OrderReason
    rawReason: number
    comment?: string
}

export type OrdersObservation = AccountObservation & HistoryObservationFields & {
    data: HistoricalOrder[]
    nextCursor: string | null
}

export type HistoryQuery = {
    from?: string
    to?: string
    limit?: number
    cursor?: string
    requireSynced?: boolean
}

export type HistoryDataset = "deals" | "orders"

export type HistoryExportQuery = {
    dataset?: HistoryDataset
    limit?: number
    cursor?: string
    exportToken?: string
}

export type HistoryExportObservation = DealsObservation | OrdersObservation

export type SymbolCommissionTier = {
    mode: "money" | "points" | "percent" | "percent_of_profit" | "disabled"
    currency: string | null
    per: "deal" | "volume" | "turnover"
    value: string
    min: string
    max: string
    from: string
    to: string
}

export type SymbolCommissionRule = {
    charged: "instant" | "daily" | "monthly"
    entry: "in_out" | "in" | "out"
    direction: "both" | "buy" | "sell"
    appliesTo: "all" | "profit" | "loss"
    rangeBy: "volume" | "turnover_money" | "turnover_volume" | "value" | "profit"
    tiers: SymbolCommissionTier[]
}

export type SymbolCommissionRoundTrip = {
    amount: string
    currency: string
}

export type SymbolCommission = {
    status: "available" | "none" | "unavailable"
    roundTripPerLot: SymbolCommissionRoundTrip | null
    currencyDigits: number | null
    rules: SymbolCommissionRule[]
}

export type SymbolSpecification = {
    symbol: string
    description?: string
    digits: number
    point: string
    contractSize: string
    tickSize: string
    tickValue: string
    currencyBase: string
    currencyProfit: string
    currencyMargin: string
    commission?: SymbolCommission
}

export type SymbolsObservation = AccountObservation & {
    data: SymbolSpecification[]
    missing: string[]
    suggestions?: Record<string, string[]>
}

export type SymbolListQuery = {
    search?: string
    limit?: number
    cursor?: string
}

export type SymbolListEntry = {
    symbol: string
    description: string
    path: string
    tradable: boolean
    tradeMode: number
}

export type SymbolListObservation = AccountObservation & {
    data: SymbolListEntry[]
    total: number
    nextCursor: string | null
}

export type SnapshotRecentTrades = {
    data: Trade[]
    nextCursor: string | null
    historySynced?: boolean
    historyState?: HistoryState
    settledThrough?: string
    serverClockOffsetSeconds?: number | null
    serverClockOffsetSource?: "derived" | "inherited" | null
}

export type Snapshot = AccountObservation & HistoryObservationFields & {
    balance: Balance
    positions: Position[]
    recentTrades: SnapshotRecentTrades
}

export type CandleTimeframe = "M1" | "M5" | "M15" | "H1" | "H4" | "D1"

export type Candle = {
    openTime: string
    serverClockOffsetSeconds: number
    open: string
    high: string
    low: string
    close: string
    tickVolume: string
    spread: number
    realVolume: string
}

export type CandlesQuery = {
    symbol: string
    timeframe: CandleTimeframe
    count?: number
    from?: string
    to?: string
    limit?: number
}

export type CandlesObservation = AccountObservation & {
    symbol: string
    timeframe: CandleTimeframe
    data: Candle[]
    nextTo: string | null
    serverClockOffsetSeconds: number
}

export type PropRuleState = "ok" | "near_breach" | "breached"
export type PropEvaluationNote =
    | "reset_equity_unobserved"
    | "reset_clock_from_server_offset"
    | "server_clock_offset_unavailable"
    | "daily_anchor_history_incomplete"
    | "high_water_mark_history_incomplete"
    | "equity_high_water_mark_sampled"

export type PropDailyLossStatus = {
    state: PropRuleState
    limit: number
    anchor: number
    anchorBasis: "balance" | "equity"
    anchorSource: "deal_history" | "snapshot" | "estimated"
    floor: number
    roomLeft: number
    usedPercent: number
    breachedAt: string | null
    closedProfitToday: number
    floatingProfit: number
    lastResetAt: string
    nextResetAt: string
    resetClockSource: "preset_timezone" | "server_clock"
}

export type PropMaxLossStatus = {
    state: PropRuleState
    type: "static" | "trailing"
    limit: number
    highWaterMark: number
    highWaterMarkSource: "initial_balance" | "deal_history" | "snapshots" | "estimated"
    floor: number
    lockedAtInitialBalance: boolean
    roomLeft: number
    usedPercent: number
    breachedAt: string | null
}

export type PropProfitTargetStatus = {
    phase: string
    phaseName: string
    targetPercent: number
    targetBalance: number
    progress: number
    progressPercent: number
    remaining: number
    reached: boolean
}

export type PropEvaluation = {
    evaluatedAt: string
    state: PropRuleState
    roomLeftToday: number
    bindingRule: "daily_loss" | "max_loss"
    dailyLoss: PropDailyLossStatus | null
    maxLoss: PropMaxLossStatus
    profitTargets: PropProfitTargetStatus[]
    notes: PropEvaluationNote[]
}

export type PropProgramPreset = {
    firm: string
    firmName: string
    program: string
    programName: string
    lastVerified: string
    sources: string[]
    unverified: string[]
    [key: string]: unknown
}

export type PropStatus = {
    accountId: string
    login: string
    server: string
    observedAt: string
    latencyMs: number
    program: {
        initialBalance: string
        preset: PropProgramPreset
    }
    source: {
        balance: string
        equity: string
        currency: string
        dealCount: number
        historyFrom: string
        historySynced: boolean
        serverClockOffsetSeconds: number | null
    }
    calculated: PropEvaluation
}

export type BacktestPriceField = "open" | "high" | "low" | "close"

export type BacktestSeries =
    | { kind: "price", field: BacktestPriceField }
    | { kind: "constant", value: number }
    | { kind: "sma", period: number, source?: BacktestPriceField }
    | { kind: "ema", period: number, source?: BacktestPriceField }
    | { kind: "rsi", period: number, source?: BacktestPriceField }
    | { kind: "atr", period: number }
    | { kind: "highest", period: number, source?: BacktestPriceField }
    | { kind: "lowest", period: number, source?: BacktestPriceField }

export type BacktestComparison = {
    kind: "crossesAbove" | "crossesBelow" | "above" | "below"
    left: BacktestSeries
    right: BacktestSeries
}

export type BacktestCondition =
    | BacktestComparison
    | { kind: "all" | "any", conditions: BacktestComparison[] }

export type BacktestStop =
    | { kind: "atr", period: number, multiple: number }
    | { kind: "percent", value: number }
    | { kind: "price", distance: number }

export type BacktestRule = {
    symbol: string
    timeframe: CandleTimeframe
    from: string
    to: string
    entries: Array<{
        side: "long" | "short"
        when: BacktestCondition
        exit?: BacktestCondition
    }>
    stop: BacktestStop
    target?: { kind: "riskMultiple", value: number }
    risk: { kind: "percentOfBalance", value: number }
    initialBalance: number
}

export type BacktestCostOptions = {
    commissionPerLotRoundTrip?: number
    spreadFloorPoints?: number
    costMultiplier?: number
}

export type BacktestRequest = {
    rule: BacktestRule
    costs?: BacktestCostOptions
    includeTrades?: boolean
}

export type BacktestTrade = {
    side: "long" | "short"
    entryTime: string
    exitTime: string
    entryPrice: number
    exitPrice: number
    stopDistance: number
    exitReason: "stop" | "target" | "signal" | "reverse" | "end"
    lots: number
    riskAmount: number
    rollovers: number
    priceProfit: number
    costs: { spread: number, swap: number, commission: number }
    netProfit: number
    netR: number
    balanceAfter: number
}

export type BacktestMetrics = {
    trades: number
    wins: number
    losses: number
    winRate: number | null
    profitFactor: number | null
    grossProfit: number
    grossLoss: number
    netProfit: number
    returnPercent: number
    finalBalance: number
    maxDrawdown: number
    maxDrawdownPercent: number
    averageNetR: number | null
}

export type BacktestInstrument = {
    symbol: string
    point: number
    contractSize: number
    tickSize: number
    tickValue: number
    volumeMin: number
    volumeMax: number
    volumeStep: number
    swapLong: number
    swapShort: number
    swapMode: number
    tripleRolloverDay: number | null
}

export type BacktestPropOverlay = {
    firm: string
    firmName: string
    program: string
    programName: string
    lastVerified: string
    sources: string[]
    initialBalance: number
    verdict: "target_reached" | "breached" | "neither"
    breach: {
        rule: "daily_loss" | "max_loss"
        time: string
        balance: number
        equity: number
        floor: number
        basis: "closed_balance" | "worst_case_floating" | "reset_mark"
    } | null
    profitTarget: {
        phase: string
        phaseName: string
        targetPercent: number
        targetBalance: number
        reachedAt: string | null
    } | null
    smallestDailyLossMargin: number | null
    smallestMaxLossMargin: number
    daysEvaluated: number
    notes: PropEvaluationNote[]
    limits: string[]
}

export type BacktestRun = {
    accountId: string
    login: string
    server: string
    source: {
        currency: string
        leverage: number
        instrument: BacktestInstrument
        instrumentObservedAt: string
        serverClockOffsetSeconds: number | null
    }
    calculated: {
        metadata: {
            symbol: string
            timeframe: CandleTimeframe
            from: string
            to: string
            bars: number
            firstBarTime: string | null
            lastBarTime: string | null
            currency: string
            historicalSpread: "approximated"
            fillModel: "next_bar_open"
            intrabarOrder: "stop_before_target"
            commissionIncluded: boolean
        }
        metrics: BacktestMetrics
        costs: { spread: number, swap: number, commission: number, total: number }
        skippedSignals: {
            position_open: number
            no_balance: number
            drawdown_halt: number
            lot_size: number
        }
        equityCurve: Array<{ time: string, balance: number }>
        trades?: BacktestTrade[]
        tradesTruncated?: boolean
        assumptions: string[]
    }
    propOverlay: BacktestPropOverlay | null
}

export type ExecutionPolicySymbol = {
    symbol: string
    maxVolume: string
}

export type ConfigureAccountExecutionRequest = {
    symbols: ExecutionPolicySymbol[]
}

export type AccountExecutionConfiguration = {
    accountId: string
    status: "enabled" | "disabled"
    symbols: ExecutionPolicySymbol[]
    updatedAt: string
}

export type ExecutionCapabilitiesObservation = AccountObservation & {
    tradeAllowed: boolean
    tradeExpert: boolean
    tradeMode: number
    marginMode: number
    fifoClose: boolean
    limitOrders: number
}

export type WorkingOrdersObservation = AccountObservation & {
    data: HistoricalOrder[]
    serverClockOffsetSeconds: number | null
    serverClockOffsetSource?: "derived" | null
}

export type OrderStatusObservation = AccountObservation & {
    order: HistoricalOrder
    deals: Deal[]
    source: "working" | "history"
    serverClockOffsetSeconds: number | null
    serverClockOffsetSource?: "derived" | null
}

export type SourceFieldUnavailable = {
    status: "unavailable"
    reason: "not_reported" | "invalid_value" | "unknown_enum_value"
}

export type ExecutionSymbol = SymbolSpecification & {
    volumeMin: string
    volumeMax: string
    volumeStep: string
    bid: string
    ask: string
    spreadPoints: number
    fillingMode: number
    orderMode: number
    tradeMode: number
    tickObservedAt: string
    swapLong: string | SourceFieldUnavailable
    swapShort: string | SourceFieldUnavailable
    swapMode: number | SourceFieldUnavailable
    tripleRolloverDay: number | SourceFieldUnavailable
    marginInitial: string | SourceFieldUnavailable
    marginMaintenance: string | SourceFieldUnavailable
    marginHedged: string | SourceFieldUnavailable
    tradeCalcMode: number | SourceFieldUnavailable
    tickValueLoss: string | SourceFieldUnavailable
}

export type ExecutionSymbolsObservation = AccountObservation & {
    data: ExecutionSymbol[]
    missing: string[]
    serverClockOffsetSeconds: number | null
    serverClockOffsetSource?: "derived" | null
}

export type OrderType = "market" | "limit" | "stop" | "stop_limit"
export type TimeInForce = "gtc" | "day" | "specified" | "specified_day"
export type FillPolicy = "auto" | "fok" | "ioc" | "return" | "boc"

export type CreateOrderRequest = {
    clientOrderId: string
    symbol: string
    side: "buy" | "sell"
    type: OrderType
    volume: string
    price?: string
    stopLimitPrice?: string
    stopLoss?: string
    takeProfit?: string
    deviationPoints?: number
    magic?: string
    fillPolicy?: FillPolicy
    timeInForce?: TimeInForce
    expiresAt?: string
}

export type ModifyOrderRequest = {
    price?: string
    stopLimitPrice?: string
    stopLoss?: string | null
    takeProfit?: string | null
    timeInForce?: TimeInForce
    expiresAt?: string
}

export type ModifyPositionRequest = {
    stopLoss?: string | null
    takeProfit?: string | null
}

export type ClosePositionRequest = {
    clientOrderId: string
    volume?: string
    deviationPoints?: number
    fillPolicy?: "auto" | "fok" | "ioc" | "return"
}

export type ExecutionCommandOperation =
    | "order.submit"
    | "order.modify"
    | "order.cancel"
    | "position.modify"
    | "position.close"

export type ExecutionCommandOutcome =
    | "accepted"
    | "rejected"
    | "commit_unknown"
    | "unresolved"

export type ExecutionBrokerStatus =
    | "placed"
    | "filled"
    | "partially_filled"
    | "canceled"
    | "expired"
    | "modified"
    | "rejected"
    | "unknown"

export type PropOrderRefusal = {
    reason: "breached" | "unprotected_exposure" | "no_stop_loss" | "exceeds_room"
    rule: "daily_loss" | "max_loss"
    roomLeft: number
    committedRisk: number | null
    worstCaseLoss: number | null
    currency: string
    suggestedStopLoss?: string | null
    hint: string
    breachedAt?: string | null
    unprotected?: Array<{ kind: "position" | "order", id: string }>
    worstCaseBasis?: "stop_loss" | "notional"
}

export type ExecutionCommand = {
    commandId: string
    operation: ExecutionCommandOperation
    outcome: ExecutionCommandOutcome
    status: ExecutionBrokerStatus
    retcode: number | null
    retcodeExternal: number | null
    retcodeDescription: string
    orderId?: string
    dealId?: string
    positionId?: string
    clientOrderId?: string
    volume: string
    price: string
    bid?: string
    ask?: string
    recovered: boolean
    errorCode: string | null
    propRefusal?: PropOrderRefusal
    observedAt: string
    latencyMs: number
}

export type FiveSocketClientOptions = {
    apiKey?: string
    baseUrl?: string
    timeoutMs?: number
    fetch?: typeof fetch
    userAgent?: string
}
