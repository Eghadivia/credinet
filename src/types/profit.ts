export type ProfitPeriod =
  | 'today'
  | 'yesterday'
  | 'week'
  | 'month'
  | 'last_month'
  | 'year'
  | 'custom'
  | 'all'

export type ProfitTotals = {
  transactionCount: number
  customerAmount: number
  providerAmount: number
  profitAmount: number
}

export type ProfitSummary = ProfitTotals & {
  timezone: string
  today: number
  week: number
  month: number
  year: number
  total: number
}

export type ProfitHistoryItem = {
  id: string
  transactionId: string
  reference: string
  createdAt: string
  completedAt: string | null
  userName: string
  userEmail: string
  serviceType: string
  serviceLabel: string
  provider: string
  customerAmount: number
  providerAmount: number
  markupPercent: number
  profitAmount: number
  status: string
  statusLabel: string
}

export type ProfitHistoryResult = {
  timezone: string
  page: number
  limit: number
  total: number
  totals: ProfitTotals
  items: ProfitHistoryItem[]
}

export type ProfitServiceRow = {
  serviceType: string
  label: string
  transactionCount: number
  customerAmount: number
  providerAmount: number
  profitAmount: number
}

export type ProfitGroupRow = {
  bucket: string
  profitAmount: number
  customerAmount: number
  providerAmount: number
  transactionCount: number
}

export type ProfitListQuery = {
  period?: ProfitPeriod
  from?: string
  to?: string
  serviceType?: string
  provider?: string
  groupBy?: 'day' | 'month' | 'year'
  page?: number
  limit?: number
}
