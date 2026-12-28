'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { BadgePercent, CalendarRange, CircleDollarSign } from 'lucide-react'

import { AdminPageHeader } from '@/components/admin/layout/admin-page-header'
import { AdminStatCard } from '@/components/admin/cards/admin-stat-card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useAdminProfitHistory, useAdminProfitSummary } from '@/queries/admin'
import { formatLagosDateTime } from '@/lib/time/lagos'
import type { ProfitListQuery, ProfitPeriod } from '@/types/profit'

const PERIODS: { value: ProfitPeriod; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
  { value: 'last_month', label: 'Last Month' },
  { value: 'year', label: 'This Year' },
  { value: 'custom', label: 'Custom Date Range' },
  { value: 'all', label: 'All Time' },
]

const SERVICES = [
  { value: 'all', label: 'All Services' },
  { value: 'AIRTIME', label: 'Airtime' },
  { value: 'DATA', label: 'Data' },
  { value: 'CABLE', label: 'Cable TV' },
  { value: 'ELECTRICITY', label: 'Electricity' },
  { value: 'EDUCATION', label: 'Education' },
]

function formatNaira(amount: number) {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount || 0)
}

function formatWhen(value: string | null) {
  if (!value) return '—'
  return formatLagosDateTime(value)
}

export function ProfitMarkupView() {
  const [period, setPeriod] = useState<ProfitPeriod>('month')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [serviceType, setServiceType] = useState('all')
  const [page, setPage] = useState(1)

  const filters = useMemo<ProfitListQuery>(() => {
    const query: ProfitListQuery = {
      period,
      serviceType: serviceType === 'all' ? undefined : serviceType,
    }
    if (period === 'custom') {
      query.from = from
      query.to = to
    }
    return query
  }, [period, from, to, serviceType])

  const customReady = period !== 'custom' || Boolean(from && to)

  const summaryQuery = useAdminProfitSummary()
  const historyQuery = useAdminProfitHistory({ ...filters, page, limit: 20 }, customReady)

  const summary = summaryQuery.data
  const totals = historyQuery.data?.totals
  const totalPages = Math.max(1, Math.ceil((historyQuery.data?.total ?? 0) / 20))

  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="Profit / Markup"
        description="Realized markup from successful airtime, data, cable, electricity, and education purchases."
        breadcrumbs={[
          { label: 'Admin', href: '/admin' },
          { label: 'Profit / Markup' },
        ]}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <AdminStatCard title="Today's Profit" value={summaryQuery.isLoading ? '…' : formatNaira(summary?.today ?? 0)} hint="Today, West Africa Time" icon={BadgePercent} />
        <AdminStatCard title="This Week's Profit" value={summaryQuery.isLoading ? '…' : formatNaira(summary?.week ?? 0)} hint="Monday–sunday" icon={BadgePercent} />
        <AdminStatCard title="This Month's Profit" value={summaryQuery.isLoading ? '…' : formatNaira(summary?.month ?? 0)} icon={CalendarRange} />
        <AdminStatCard title="This Year's Profit" value={summaryQuery.isLoading ? '…' : formatNaira(summary?.year ?? 0)} icon={CalendarRange} />
        <AdminStatCard title="Total Profit" value={summaryQuery.isLoading ? '…' : formatNaira(summary?.total ?? 0)} hint="All successful purchases" icon={CircleDollarSign} />
      </div>

      {summaryQuery.isError ? <p className="text-sm text-rose-600">Could not load profit summary.</p> : null}

      <Card className="rounded-2xl border-zinc-200/80 bg-white shadow-sm">
        <CardHeader className="space-y-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0">
              <CardTitle className="text-lg text-zinc-900">Profit history</CardTitle>
              <CardDescription>Only successful purchases are realized profit. Failed, cancelled, and refunded purchases are excluded.</CardDescription>
            </div>
            <div className="flex w-full flex-col gap-3 sm:w-auto sm:items-end">
              <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:justify-end">
                <Select
                  value={period}
                  onValueChange={(value) => {
                    setPeriod(value as ProfitPeriod)
                    setPage(1)
                  }}
                >
                  <SelectTrigger className="h-11 w-full rounded-xl sm:w-[180px]">
                    <SelectValue placeholder="Period" />
                  </SelectTrigger>
                  <SelectContent>
                    {PERIODS.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select
                  value={serviceType}
                  onValueChange={(value) => {
                    setServiceType(value)
                    setPage(1)
                  }}
                >
                  <SelectTrigger className="h-11 w-full rounded-xl sm:w-[180px]">
                    <SelectValue placeholder="Service" />
                  </SelectTrigger>
                  <SelectContent>
                    {SERVICES.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {period === 'custom' ? (
                <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:justify-end">
                  <Input type="date" value={from} onChange={(event) => { setFrom(event.target.value); setPage(1) }} className="h-11 rounded-xl sm:w-[180px]" />
                  <Input type="date" value={to} onChange={(event) => { setTo(event.target.value); setPage(1) }} className="h-11 rounded-xl sm:w-[180px]" />
                </div>
              ) : null}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-4 md:grid-cols-4">
            <div className="rounded-2xl bg-zinc-50 p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">Selected period</p>
              <p className="mt-2 text-2xl font-bold text-zinc-900">{historyQuery.isLoading ? '…' : formatNaira(totals?.profitAmount ?? 0)}</p>
              <p className="mt-1 text-sm text-zinc-500">{totals?.transactionCount ?? 0} successful transactions</p>
            </div>
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-emerald-700">Customer revenue</p>
              <p className="mt-2 text-2xl font-bold text-emerald-900">{formatNaira(totals?.customerAmount ?? 0)}</p>
            </div>
            <div className="rounded-2xl border border-zinc-200 bg-white p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">Provider cost</p>
              <p className="mt-2 text-2xl font-bold text-zinc-900">{formatNaira(totals?.providerAmount ?? 0)}</p>
            </div>
            <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-primary">Profit / markup</p>
              <p className="mt-2 text-2xl font-bold text-zinc-900">{formatNaira(totals?.profitAmount ?? 0)}</p>
            </div>
          </div>

          {historyQuery.isError ? <p className="text-sm text-rose-600">Could not load profit history.</p> : null}

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Transaction</TableHead>
                  <TableHead>Date & time</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Service</TableHead>
                  <TableHead>Provider</TableHead>
                  <TableHead className="text-right">Customer</TableHead>
                  <TableHead className="text-right">Provider cost</TableHead>
                  <TableHead className="text-right">Markup %</TableHead>
                  <TableHead className="text-right">Profit</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(historyQuery.data?.items ?? []).map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>
                      <Link href={`/admin/transactions/${row.id}`} className="font-medium text-zinc-900 underline-offset-4 hover:underline">
                        {row.transactionId}
                      </Link>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{formatWhen(row.completedAt || row.createdAt)}</TableCell>
                    <TableCell>
                      <div className="font-medium text-zinc-900">{row.userName}</div>
                      <div className="text-xs text-zinc-500">{row.userEmail}</div>
                    </TableCell>
                    <TableCell>{row.serviceLabel}</TableCell>
                    <TableCell>{row.provider}</TableCell>
                    <TableCell className="text-right">{formatNaira(row.customerAmount)}</TableCell>
                    <TableCell className="text-right">{formatNaira(row.providerAmount)}</TableCell>
                    <TableCell className="text-right">{row.markupPercent}%</TableCell>
                    <TableCell className="text-right font-semibold text-emerald-700">{formatNaira(row.profitAmount)}</TableCell>
                    <TableCell>
                      <Badge className="border-emerald-200 bg-emerald-50 text-emerald-700" variant="outline">
                        {row.statusLabel}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
                {!historyQuery.isLoading && (historyQuery.data?.items.length ?? 0) === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} className="py-8 text-center text-sm text-zinc-500">
                      No realized profit in this period.
                    </TableCell>
                  </TableRow>
                ) : null}
              </TableBody>
            </Table>
          </div>

          <div className="flex items-center justify-between">
            <p className="text-sm text-zinc-500">
              Page {page} of {totalPages}
            </p>
            <div className="flex gap-2">
              <Button variant="outline" className="rounded-xl" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>
                Previous
              </Button>
              <Button variant="outline" className="rounded-xl" disabled={page >= totalPages} onClick={() => setPage((current) => current + 1)}>
                Next
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
