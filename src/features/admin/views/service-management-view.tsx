'use client'

import { useEffect, useMemo, useState } from 'react'
import { CalendarDays, Download, Settings2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { AdminPageHeader } from '@/components/admin/layout/admin-page-header'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

import { PricingMarkupDialog } from '@/components/admin/pricing-markup-dialog'
import { TransactionDetailDialog } from '@/components/admin/transaction-detail-dialog'

import { useAdminRbac } from '@/context/admin-rbac-provider'

import {
  pricingRowMatchesModule,
  moduleToPricingServiceType,
  mapApiPricingToRow,
} from '@/lib/admin/map-api-pricing'

import {
  mapApiTransactionToRow,
  mapApiServiceTypeToLabel,
  txUiFilterToApiQuery,
} from '@/lib/admin/map-transaction'

import {
  dayBoundsIso,
  formatDisplayDate,
  moduleToApiType,
  ServiceTxModule,
  todayDateInputValue,
  type ServiceManagementModule,
} from '@/lib/admin/service-module'

import {
  useAdminPricing,
  useAdminProfitRange,
  useAdminTransactions,
  useUpdatePricingMarkup,
  useExportTransactions,
} from '@/queries/admin'

import type { PricingRow, AdminTransactionRow } from '@/types/admin'

import type {
  ApiServiceType,
  UpdatePricingMarkupBody,
} from '@/types/admin-api'

import {
  AIRTIME_MARKUP_FALLBACKS,
  CABLE_MARKUP_FALLBACKS,
  DATA_MARKUP_FALLBACKS,
  EDUCATION_MARKUP_FALLBACKS,
} from '@/lib/admin/pricing-markup.constants'
import { cn } from '@/lib/utils'

const PAGE_SIZE = 10

const PROVIDERS_BY_SERVICE: Record<string, string[]> = {
  AIRTIME: [...AIRTIME_MARKUP_FALLBACKS],
  DATA: [...DATA_MARKUP_FALLBACKS],
  ELECTRICITY: [],
  CABLE: [...CABLE_MARKUP_FALLBACKS],
  EDUCATION: EDUCATION_MARKUP_FALLBACKS.map((p) => p.name),
}

const MODULE_TITLES: Record<ServiceManagementModule, string> = {
  all: 'Service Management',
  airtime: 'Airtime Services',
  databundle: 'Data Bundle Services',
  electricity: 'Electricity Services',
  cable: 'Cable TV Services',
  education: 'Education Services',
}

/** Round to kobo (2 decimal places) so display stays consistent. */
function roundNaira(n: number) {
  return Math.round((n + Number.EPSILON) * 100) / 100
}

function formatNaira(n: number) {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(roundNaira(n))
}

function formatProviderName(provider: string) {
  if (!provider) return '-'

  const educationMatch = EDUCATION_MARKUP_FALLBACKS.find(
    (p) =>
      p.slug === provider.toLowerCase() ||
      p.name.toLowerCase() === provider.toLowerCase(),
  )
  if (educationMatch) return educationMatch.name

  const key = provider.toLowerCase()
  const map: Record<string, string> = {
    '9mobile': '9mobile',
    dstv: 'DSTV',
    gotv: 'GOTV',
    mtn: 'MTN',
    glo: 'Glo',
    airtel: 'Airtel',
    startimes: 'Startimes',
    waec: 'WAEC',
    neco: 'NECO',
    nabteb: 'NABTEB',
    waec_registration: 'WAEC Registration PIN',
  }

  if (map[key]) return map[key]
  return provider
}

export function ServiceManagementView({
  module = 'all',
}: {
  module?: ServiceManagementModule
}) {
  const { role } = useAdminRbac()

  const isSuper = role === 'super_admin'

  const [pricingRow, setPricingRow] = useState<PricingRow | null>(null)
  const [pricingOpen, setPricingOpen] = useState(false)

  const [selectedDate, setSelectedDate] = useState(todayDateInputValue())
  const [page, setPage] = useState(1)
  const [detailRow, setDetailRow] = useState<AdminTransactionRow | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)

  const pricingListQuery = useMemo(
    () => ({
      serviceType: moduleToPricingServiceType(module),
    }),
    [module],
  )

  const pricingQuery = useAdminPricing(pricingListQuery, isSuper)
  const updateMarkup = useUpdatePricingMarkup()

  const filteredPricing = useMemo(() => {
    return (pricingQuery.data ?? [])
      .map(mapApiPricingToRow)
      .filter((row) => pricingRowMatchesModule(module, row))
  }, [pricingQuery.data, module])

  /**
   * Prefer live VTU catalog rows from the API.
   * Fall back to known providers only when the API returns nothing.
   */
  const serviceMarkupRows = useMemo(() => {
    if (filteredPricing.length > 0) {
      return filteredPricing
    }

    const st = moduleToPricingServiceType(module)
    if (!st) return []

    if (st === 'EDUCATION') {
      return EDUCATION_MARKUP_FALLBACKS.map((provider) => ({
        id: `${st}-${provider.slug}`,
        serviceType: st,
        serviceName: mapApiServiceTypeToLabel(st),
        provider: provider.slug,
        providerName: provider.name,
        basePrice: 0,
        markupPercent: 0,
        finalPrice: 0,
      }))
    }

    const providers = PROVIDERS_BY_SERVICE[st] ?? []

    return providers.map((provider) => ({
      id: `${st}-${provider.toLowerCase()}`,
      serviceType: st,
      serviceName: mapApiServiceTypeToLabel(st),
      provider: provider.toLowerCase(),
      providerName: provider,
      basePrice: 0,
      markupPercent: 0,
      finalPrice: 0,
    }))
  }, [filteredPricing, module])

  const handleSaveMarkup = (body: UpdatePricingMarkupBody) => {
    updateMarkup.mutate(body, {
      onSuccess: () => {
        setPricingOpen(false)
        setPricingRow(null)
      },
    })
  }

  const apiType =
    module !== 'all' ? moduleToApiType(module as ServiceTxModule) : undefined

  const successFilters = useMemo(() => txUiFilterToApiQuery('Successful'), [])

  const { from, to } = useMemo(() => dayBoundsIso(selectedDate), [selectedDate])

  useEffect(() => {
    setPage(1)
  }, [selectedDate])

  const txQueryPayload = useMemo(
    () => ({
      type: apiType as ApiServiceType,
      from,
      to,
      ...successFilters,
      page,
      limit: PAGE_SIZE,
    }),
    [apiType, from, to, successFilters, page],
  )

  const profitRangeQuery = useAdminProfitRange({
    period: 'custom',
    from: selectedDate,
    to: selectedDate,
    serviceType: moduleToPricingServiceType(module),
  })

  const txQuery = useAdminTransactions(txQueryPayload)
  const exportTx = useExportTransactions()

  const rows = useMemo(() => {
    return (txQuery.data?.transactions ?? [])
      .map(mapApiTransactionToRow)
      .filter((r) => r.status === 'Successful')
  }, [txQuery.data?.transactions])

  const totalPayments = profitRangeQuery.data?.customerAmount ?? 0
  const totalProviderCost = profitRangeQuery.data?.providerAmount ?? 0
  const totalProfit = profitRangeQuery.data?.profitAmount ?? 0
  const profitTransactionCount = profitRangeQuery.data?.transactionCount ?? 0

  const totalPages = Math.max(
    1,
    Math.ceil((txQuery.data?.meta?.total ?? rows.length) / PAGE_SIZE),
  )

  const handleExport = () => {
    exportTx.mutate({
      type: apiType as ApiServiceType,
      from,
      to,
      ...successFilters,
    })
  }

  const pageTitle = MODULE_TITLES[module] ?? 'Service Management'

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={pageTitle}
        breadcrumbs={[
          { label: 'Admin', href: '/admin' },
          { label: pageTitle },
        ]}
      />

      <Tabs defaultValue="markup" className="gap-6">
        <TabsList className="h-11 rounded-xl bg-zinc-100 p-1">
          <TabsTrigger
            value="markup"
            className="rounded-lg px-4 data-[state=active]:bg-white data-[state=active]:shadow-sm"
          >
            Markup
          </TabsTrigger>
          <TabsTrigger
            value="transactions"
            className="rounded-lg px-4 data-[state=active]:bg-white data-[state=active]:shadow-sm"
          >
            Transactions
          </TabsTrigger>
        </TabsList>

        <TabsContent value="markup" className="mt-0 space-y-6">
          <Card className="rounded-2xl border-zinc-200/80 bg-white shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg text-zinc-900">
                Pricing & Markup Management
              </CardTitle>
              <CardDescription>
                Providers are loaded live from your VTU catalog. Set markup
                independently for each provider — new providers appear here
                automatically.
              </CardDescription>
            </CardHeader>

            <CardContent>
              {!isSuper ? (
                <p className="text-sm text-zinc-600">
                  Pricing and markup updates are available to Super Admins only.
                </p>
              ) : pricingQuery.isError ? (
                <p className="text-sm text-rose-600">Could not load pricing.</p>
              ) : pricingQuery.isLoading ? (
                <Skeleton className="h-48 w-full rounded-xl" />
              ) : (
                <div className="overflow-hidden rounded-xl border border-zinc-200">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-zinc-50/80">
                        <TableHead>Service type</TableHead>
                        <TableHead>Provider</TableHead>
                        <TableHead>Markup</TableHead>
                        <TableHead className="text-right pr-6">Action</TableHead>
                      </TableRow>
                    </TableHeader>

                    <TableBody>
                      {serviceMarkupRows.length === 0 ? (
                        <TableRow>
                          <TableCell
                            colSpan={4}
                            className="py-12 text-center text-sm text-zinc-500"
                          >
                            No providers available from the VTU catalog yet.
                          </TableCell>
                        </TableRow>
                      ) : (
                        serviceMarkupRows.map((row) => (
                          <TableRow key={row.id} className="hover:bg-zinc-50/60">
                            <TableCell className="font-medium text-zinc-900">
                              {row.serviceName}
                            </TableCell>
                            <TableCell className="font-medium text-zinc-700">
                              {formatProviderName(
                                row.providerName || row.provider,
                              )}
                            </TableCell>
                            <TableCell>
                              <span className="font-semibold text-zinc-900">
                                {Number(row.markupPercent ?? 0)}%
                              </span>
                            </TableCell>
                            <TableCell className="text-right pr-6">
                              <Button
                                variant="outline"
                                className="rounded-xl border-zinc-200"
                                type="button"
                                disabled={updateMarkup.isPending}
                                onClick={() => {
                                  setPricingRow(row)
                                  setPricingOpen(true)
                                }}
                              >
                                <Settings2 className="mr-2 h-4 w-4" />
                                Update Markup
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="transactions" className="mt-0 space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative">
              <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <Input
                type="date"
                value={selectedDate}
                max={todayDateInputValue()}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="h-11 w-[280px] rounded-xl border-zinc-200 bg-white pl-10"
              />
            </div>

            <Button
              onClick={handleExport}
              variant="outline"
              className="h-11 rounded-xl border-zinc-200"
              disabled={exportTx.isPending}
            >
              <Download className="mr-2 h-4 w-4" />
              Export CSV
            </Button>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <Card className="rounded-2xl border-blue-200/50 bg-blue-50 shadow-sm">
              <CardHeader>
                <CardTitle>Total Payments</CardTitle>
                <CardDescription>Successful customer payments</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-blue-600">
                  {formatNaira(totalPayments)}
                </div>
                <p className="mt-2 text-sm text-zinc-600">
                  {profitTransactionCount} successful transaction
                  {profitTransactionCount !== 1 ? 's' : ''}
                </p>
              </CardContent>
            </Card>

            <Card className="rounded-2xl border-red-200/50 bg-red-50 shadow-sm">
              <CardHeader>
                <CardTitle>Total Payable to Provider</CardTitle>
                <CardDescription>Provider settlement amount</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-red-600">
                  {formatNaira(totalProviderCost)}
                </div>
                <p className="mt-2 text-sm text-zinc-600">
                  Profit:{' '}
                  <span className="font-semibold text-green-600">
                    {formatNaira(totalProfit)}
                  </span>
                </p>
              </CardContent>
            </Card>
          </div>

          <Card className="rounded-2xl border-zinc-200/80 bg-white shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg text-zinc-900">
                Successful Transactions
              </CardTitle>
              <CardDescription>
                Successful transactions for the selected date.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              {txQuery.isError ? (
                <p className="text-sm text-rose-600">
                  Could not load transactions.
                </p>
              ) : txQuery.isLoading ? (
                <p className="py-12 text-center text-sm text-zinc-500">
                  Loading transactions...
                </p>
              ) : (
                <div className="overflow-hidden rounded-xl border border-zinc-200">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-zinc-50/80">
                        <TableHead className="w-12 text-center">S/N</TableHead>
                        <TableHead>Customer</TableHead>
                        <TableHead>Provider</TableHead>
                        <TableHead className="text-right pr-6">Amount</TableHead>
                        <TableHead className="pl-6">Status</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead className="text-right">Action</TableHead>
                      </TableRow>
                    </TableHeader>

                    <TableBody>
                      {rows.length > 0 ? (
                        rows.map((r, idx) => (
                          <TableRow key={r.id} className="hover:bg-zinc-50/60">
                            <TableCell className="text-center text-sm text-zinc-600">
                              {(page - 1) * PAGE_SIZE + idx + 1}
                            </TableCell>
                            <TableCell className="text-zinc-700">
                              {r.user}
                            </TableCell>
                            <TableCell className="font-medium text-zinc-700">
                              {formatProviderName(r.provider)}
                            </TableCell>
                            <TableCell className="text-right font-semibold text-zinc-900 pr-6">
                              {formatNaira(r.amount)}
                            </TableCell>
                            <TableCell className="pl-6">
                              <Badge
                                variant="outline"
                                className={cn(
                                  'rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700',
                                )}
                              >
                                {r.status}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-sm text-zinc-600">
                              {r.date}
                            </TableCell>
                            <TableCell className="text-right">
                              <Button
                                variant="outline"
                                size="sm"
                                className="rounded-lg border-zinc-200"
                                onClick={() => {
                                  setDetailRow(r)
                                  setDetailOpen(true)
                                }}
                              >
                                View
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell
                            colSpan={7}
                            className="py-12 text-center text-sm text-zinc-500"
                          >
                            No successful transactions found for{' '}
                            {formatDisplayDate(selectedDate)}.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              )}

              <div className="flex items-center justify-between pt-2 text-sm text-zinc-500">
                <span>
                  Page{' '}
                  <span className="font-semibold text-zinc-800">{page}</span> of{' '}
                  <span className="font-semibold text-zinc-800">
                    {totalPages}
                  </span>
                </span>

                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-lg"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-lg"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <PricingMarkupDialog
        open={pricingOpen}
        onOpenChange={(open) => {
          setPricingOpen(open)
          if (!open) setPricingRow(null)
        }}
        row={pricingRow}
        isSaving={updateMarkup.isPending}
        onSave={handleSaveMarkup}
      />

      <TransactionDetailDialog
        open={detailOpen}
        onOpenChange={setDetailOpen}
        row={detailRow}
      />
    </div>
  )
}
