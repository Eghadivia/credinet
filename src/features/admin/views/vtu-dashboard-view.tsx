'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import { Activity, ArrowDownRight, ArrowUpRight, Plug, Receipt, RefreshCw, Users, Wallet } from 'lucide-react'

import { AdminStatCard } from '@/components/admin/cards/admin-stat-card'
import { AdminPageHeader } from '@/components/admin/layout/admin-page-header'
import { MonthlySalesChart } from '@/components/charts/monthly-sales-chart'
import { WeeklyActivityChart } from '@/components/charts/weekly-activity-chart'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useAdminRbac } from '@/context/admin-rbac-provider'
import { dashboardStatCards } from '@/data/mock/admin-dashboard'
import { extractDashboardMetrics } from '@/lib/admin/dashboard-metrics'
import { useAdminUserStats } from '@/queries/admin-users'
import { useAdminDashboard, useAdminMonthlyRevenue, useAdminProviderSettings, useAdminRefunds, useAdminWalletTotal, useAdminWeeklyActivity } from '@/queries/admin'
import { formatLagosCalendarLabel, lagosYear } from '@/lib/time/lagos'

const ICONS = [Receipt, ArrowUpRight, ArrowDownRight, Activity, Wallet] as const

function trendLabel(name: string, pct: number | null | undefined) {
  if (pct == null) return `${name} flat vs last week`
  if (pct === 0) return `${name} flat vs last week`
  const direction = pct > 0 ? 'up' : 'down'
  return `${name} ${direction} ${Math.abs(pct).toFixed(1)}% vs last week`
}

function formatWalletTotal(amount: number, currency = 'NGN') {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

function providerLabel(value?: string) {
  if (!value) return 'Not set'
  if (value === 'TOPUPBOX') return 'TopupBox'
  if (value === 'VTUGATE') return 'VTUGate'
  return value
}

function formatRevenueHint(n: number | undefined) {
  if (n === undefined) return undefined
  if (n >= 1e9) return `₦${(n / 1e9).toFixed(2)}B`
  if (n >= 1e6) return `₦${(n / 1e6).toFixed(2)}M`
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(n)
}

export function VtuDashboardView() {
  const { can } = useAdminRbac()
  const year = lagosYear()
  const showFinancial = can('revenue') || can('profit')
  const showWalletTotal = can('admins')
  const showOperationsDesk = can('dashboard') && !showFinancial

  const dashboardQuery = useAdminDashboard(can('dashboard'))
  const walletQuery = useAdminWalletTotal(showWalletTotal)
  const weeklyQuery = useAdminWeeklyActivity(can('dashboard') && showFinancial)
  const revenueQuery = useAdminMonthlyRevenue(year, can('dashboard') && showFinancial)
  const userStatsQuery = useAdminUserStats(showOperationsDesk)
  const refundsQuery = useAdminRefunds({ page: 1, limit: 1 }, showOperationsDesk)
  const pendingRefundsQuery = useAdminRefunds(
    { page: 1, limit: 1, status: 'REFUND_PENDING' },
    showOperationsDesk,
  )
  const providerQuery = useAdminProviderSettings(showOperationsDesk)

  const stats = useMemo(() => {
    const m = extractDashboardMetrics(dashboardQuery.data)
    const base = dashboardStatCards
    const withWallet = <T extends { title: string }>(rows: T[]) => {
      if (!showWalletTotal) return rows
      const wallets = walletQuery.data?.userCount
      return [
        ...rows,
        {
          title: 'Total wallet balance',
          value: walletQuery.isError
            ? '—'
            : formatWalletTotal(walletQuery.data?.totalWalletBalance ?? 0, walletQuery.data?.currency),
          hint:
            wallets != null
              ? `${wallets.toLocaleString()} user wallets`
              : 'Across every user wallet',
          icon: Wallet,
        },
      ]
    }

    if (!m) {
      const rows = base.map((c, idx) => ({
        ...c,
        icon: ICONS[idx % ICONS.length],
      }))
      return withWallet(showFinancial ? rows : rows.slice(0, 4))
    }
    const daily = formatRevenueHint(m.dailyRevenueNgn)
    const full = [
      {
        ...base[0],
        value: m.totalTransactions != null ? m.totalTransactions.toLocaleString() : base[0].value,
        hint:
          m.totalTransactionsChangePct != null
            ? `${m.totalTransactionsChangePct >= 0 ? '+' : ''}${m.totalTransactionsChangePct.toFixed(1)}% vs prior period`
            : base[0].hint,
        icon: ICONS[0],
      },
      {
        ...base[1],
        value: m.successfulTransactions != null ? m.successfulTransactions.toLocaleString() : base[1].value,
        hint: m.successRatePct != null ? `${m.successRatePct.toFixed(1)}% success rate` : base[1].hint,
        icon: ICONS[1],
      },
      {
        ...base[2],
        value: m.failedTransactions != null ? m.failedTransactions.toLocaleString() : base[2].value,
        icon: ICONS[2],
      },
      {
        ...base[3],
        value: m.pendingTransactions != null ? m.pendingTransactions.toLocaleString() : base[3].value,
        icon: ICONS[3],
      },
      {
        ...base[4],
        value: daily ?? base[4].value,
        icon: ICONS[4],
      },
    ]
    return withWallet(showFinancial ? full : full.slice(0, 4))
  }, [dashboardQuery.data, showFinancial, showWalletTotal, walletQuery.data, walletQuery.isError])

  const revenueChartLoading = showFinancial && (revenueQuery.isLoading || revenueQuery.isFetching)

  return (
    <div className="relative space-y-10 pb-6">
      <div
        className="pointer-events-none absolute inset-x-0 -top-8 h-80 max-w-[1600px] bg-[radial-gradient(ellipse_70%_55%_at_50%_-10%,rgba(248,75,68,0.14),transparent_55%)]"
        aria-hidden
      />

      <div className="relative space-y-10">
        <section className="overflow-hidden rounded-3xl border border-zinc-200/90 bg-white/90 p-6 shadow-[0_1px_0_rgba(15,23,42,0.04),0_18px_48px_-24px_rgba(15,23,42,0.12)] backdrop-blur-sm sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-3">
              {/* <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-semibold text-primary">
                <Sparkles className="h-3.5 w-3.5" />
                {roleLabel} workspace
              </div> */}
              <AdminPageHeader
                title="Dashboard overview"
                description={
                  showOperationsDesk
                    ? 'User accounts, refunds, and the utility provider for this CrediNet Admin workspace.'
                    : undefined
                }
              />
            </div>
            {/* {can('transactions') ? (
              <Button asChild className="h-11 shrink-0 rounded-xl px-5 shadow-sm">
                <Link href="/admin/transactions">Open transactions</Link>
              </Button>
            ) : null} */}
          </div>
        </section>

        {can('dashboard') ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {dashboardQuery.isLoading || (showWalletTotal && walletQuery.isLoading) ? (
              Array.from({ length: (showFinancial ? 5 : 4) + (showWalletTotal ? 1 : 0) }).map((_, i) => (
                <Skeleton key={i} className="h-[128px] rounded-2xl" />
              ))
            ) : (
              stats.map((s) => <AdminStatCard key={s.title} {...s} icon={s.icon} />)
            )}
          </div>
        ) : null}

        {dashboardQuery.isError ? (
          <p className="text-sm text-rose-600">Could not load dashboard metrics. Check `GET /admin/dashboard`.</p>
        ) : null}

        {showOperationsDesk ? (
          <div className="grid gap-4 lg:grid-cols-3">
            <Link
              href="/admin/users"
              className="group rounded-3xl border border-zinc-200/90 bg-white p-6 shadow-[0_18px_48px_-28px_rgba(15,23,42,0.15)] transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
                <Users className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-lg font-semibold text-zinc-900">User management</h2>
              <p className="mt-1 text-sm text-zinc-500">Review accounts, new signups, and restricted users.</p>
              {userStatsQuery.isLoading ? (
                <Skeleton className="mt-5 h-8 w-24 rounded-lg" />
              ) : (
                <p className="mt-5 text-3xl font-bold tracking-tight text-zinc-900">
                  {(userStatsQuery.data?.totalUsers ?? 0).toLocaleString()}
                </p>
              )}
              <p className="mt-1 text-xs text-zinc-500">
                {(userStatsQuery.data?.activeUsers ?? 0).toLocaleString()} active ·{' '}
                {(userStatsQuery.data?.newUsers7d ?? 0).toLocaleString()} new this week
              </p>
            </Link>

            <Link
              href="/admin/refunds"
              className="group rounded-3xl border border-zinc-200/90 bg-white p-6 shadow-[0_18px_48px_-28px_rgba(15,23,42,0.15)] transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
                <RefreshCw className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-lg font-semibold text-zinc-900">Refund management</h2>
              <p className="mt-1 text-sm text-zinc-500">Open refund requests that still need a decision.</p>
              {pendingRefundsQuery.isLoading ? (
                <Skeleton className="mt-5 h-8 w-24 rounded-lg" />
              ) : (
                <p className="mt-5 text-3xl font-bold tracking-tight text-zinc-900">
                  {(pendingRefundsQuery.data?.meta.total ?? 0).toLocaleString()}
                </p>
              )}
              <p className="mt-1 text-xs text-zinc-500">
                Pending · {(refundsQuery.data?.meta.total ?? 0).toLocaleString()} refunds in total
              </p>
            </Link>

            <Link
              href="/admin/settings/provider"
              className="group rounded-3xl border border-zinc-200/90 bg-white p-6 shadow-[0_18px_48px_-28px_rgba(15,23,42,0.15)] transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
                <Plug className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-lg font-semibold text-zinc-900">Provider settings</h2>
              <p className="mt-1 text-sm text-zinc-500">The utility provider currently handling purchases.</p>
              {providerQuery.isLoading ? (
                <Skeleton className="mt-5 h-8 w-32 rounded-lg" />
              ) : (
                <p className="mt-5 text-3xl font-bold tracking-tight text-zinc-900">
                  {providerLabel(providerQuery.data?.provider)}
                </p>
              )}
              <p className="mt-1 text-xs text-zinc-500">Active provider</p>
            </Link>
          </div>
        ) : null}

        {showFinancial ? (
        <div className="grid gap-6 lg:grid-cols-2">
            <Card className="rounded-3xl border-zinc-200/90 bg-white shadow-[0_18px_48px_-28px_rgba(15,23,42,0.15)] lg:col-span-2">
              <CardHeader className="border-b border-zinc-100 pb-4">
                <CardTitle className="text-lg text-zinc-900">Monthly sales analytics</CardTitle>
              </CardHeader>
              <CardContent className="pt-6">
                {revenueChartLoading ? (
                  <Skeleton className="h-80 w-full rounded-2xl" />
                ) : (
                  <MonthlySalesChart data={revenueQuery.data} />
                )}
              </CardContent>
            </Card>

          <Card className="rounded-3xl border-zinc-200/90 bg-white shadow-[0_18px_48px_-28px_rgba(15,23,42,0.15)] lg:col-span-2">
            <CardHeader className="border-b border-zinc-100 pb-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <CardTitle className="text-lg text-zinc-900">Weekly activity</CardTitle>
                  <CardDescription className="text-zinc-600">
                    {weeklyQuery.data?.week?.startDate
                      ? `${formatLagosCalendarLabel(weeklyQuery.data.week.startDate)} – ${formatLagosCalendarLabel(weeklyQuery.data.week.endDate)} · West Africa Time`
                      : 'Monday–Sunday in West Africa Time'}
                  </CardDescription>
                </div>
                {weeklyQuery.data?.trend ? (
                  <p className="text-sm font-medium text-zinc-700">
                    {trendLabel(
                      'Transactions',
                      weeklyQuery.data.trend.transactionsChangePct,
                    )}
                    {showFinancial
                      ? ` · ${trendLabel('Revenue', weeklyQuery.data.trend.revenueChangePct)}`
                      : ''}
                  </p>
                ) : null}
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              {weeklyQuery.isLoading ? (
                <Skeleton className="h-[340px] w-full rounded-2xl" />
              ) : weeklyQuery.isError ? (
                <p className="text-sm text-rose-600">Could not load weekly activity. Check `GET /admin/analytics/weekly-activity`.</p>
              ) : (
                <WeeklyActivityChart data={weeklyQuery.data?.dailyActivity ?? []} showRevenue={showFinancial} />
              )}
            </CardContent>
          </Card>
        </div>
        ) : null}
      </div>
    </div>
  )
}
