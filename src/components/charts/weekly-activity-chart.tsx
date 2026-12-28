'use client'

import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import type { WeeklyActivityDay } from '@/types/admin-api'

type WeeklyActivityChartProps = {
  data: WeeklyActivityDay[]
  /** When false, hide revenue and profit (roles without financial analytics). */
  showRevenue?: boolean
}

const COLORS = {
  transactions: '#1e293b',
  successful: '#059669',
  failed: '#e11d48',
  revenue: '#f84b44',
  profit: '#d97706',
}

function formatCount(value: number) {
  return new Intl.NumberFormat('en-NG').format(value)
}

function formatNaira(value: number) {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 2,
  }).format(value)
}

function formatCountAxis(value: number) {
  if (Math.abs(value) >= 1000) {
    const scaled = value / 1000
    return `${Number.isInteger(scaled) ? scaled : scaled.toFixed(1)}k`
  }
  return String(value)
}

function formatNairaAxis(value: number) {
  const abs = Math.abs(value)
  if (abs >= 1_000_000) return `₦${(value / 1_000_000).toFixed(abs >= 10_000_000 ? 0 : 1)}m`
  if (abs >= 1000) return `₦${(value / 1000).toFixed(abs >= 10_000 ? 0 : 1)}k`
  return `₦${value}`
}

function WeeklyTooltip({
  active,
  payload,
  showRevenue,
}: {
  active?: boolean
  payload?: Array<{ payload?: WeeklyActivityDay }>
  showRevenue: boolean
}) {
  const row = payload?.[0]?.payload
  if (!active || !row) return null

  const lines = [
    ['Transactions', formatCount(row.transactions)],
    ['Successful', formatCount(row.successful)],
    ['Failed', formatCount(row.failed)],
  ]
  if (showRevenue) {
    lines.push(['Revenue', formatNaira(row.revenue)])
    lines.push(['Profit', formatNaira(row.profit)])
  }

  return (
    <div className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs shadow-[0_10px_30px_rgba(15,23,42,0.08)]">
      <p className="mb-1 font-semibold text-zinc-900">
        {row.day}
        <span className="ml-1 font-medium text-zinc-500">{row.date}</span>
      </p>
      <ul className="space-y-0.5">
        {lines.map(([label, value]) => (
          <li key={label} className="flex items-center justify-between gap-6 text-zinc-700">
            <span>{label}</span>
            <span className="font-semibold text-zinc-900">{value}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function WeeklyActivityChart({ data, showRevenue = true }: WeeklyActivityChartProps) {
  return (
    <div className="h-[340px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" vertical={false} />
          <XAxis
            dataKey="day"
            tickLine={false}
            axisLine={false}
            tick={{ fill: '#71717a', fontSize: 12 }}
            tickFormatter={(day: string) => day.slice(0, 3)}
          />
          <YAxis
            yAxisId="count"
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
            tick={{ fill: '#71717a', fontSize: 12 }}
            tickFormatter={formatCountAxis}
            width={42}
          />
          {showRevenue ? (
            <YAxis
              yAxisId="money"
              orientation="right"
              tickLine={false}
              axisLine={false}
              tick={{ fill: '#71717a', fontSize: 12 }}
              tickFormatter={formatNairaAxis}
              width={64}
            />
          ) : null}
          <Tooltip content={<WeeklyTooltip showRevenue={showRevenue} />} />
          <Legend verticalAlign="bottom" height={36} />
          <Bar
            yAxisId="count"
            dataKey="transactions"
            name="Transactions"
            fill={COLORS.transactions}
            radius={[5, 5, 0, 0]}
            maxBarSize={18}
          />
          <Bar
            yAxisId="count"
            dataKey="successful"
            name="Successful"
            fill={COLORS.successful}
            radius={[5, 5, 0, 0]}
            maxBarSize={18}
          />
          <Bar
            yAxisId="count"
            dataKey="failed"
            name="Failed"
            fill={COLORS.failed}
            radius={[5, 5, 0, 0]}
            maxBarSize={18}
          />
          {showRevenue ? (
            <Line
              yAxisId="money"
              type="monotone"
              dataKey="revenue"
              name="Revenue"
              stroke={COLORS.revenue}
              strokeWidth={2.5}
              dot={{ r: 3, fill: COLORS.revenue }}
              activeDot={{ r: 5 }}
            />
          ) : null}
          {showRevenue ? (
            <Line
              yAxisId="money"
              type="monotone"
              dataKey="profit"
              name="Profit"
              stroke={COLORS.profit}
              strokeWidth={2.5}
              dot={{ r: 3, fill: COLORS.profit }}
              activeDot={{ r: 5 }}
            />
          ) : null}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
