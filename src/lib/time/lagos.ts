export const APP_TIME_ZONE = 'Africa/Lagos'

function asDate(value: string | Date | number | null | undefined): Date | null {
  if (value == null || value === '') return null
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

function part(
  parts: Intl.DateTimeFormatPart[],
  type: Intl.DateTimeFormatPartTypes,
): string {
  return parts.find((item) => item.type === type)?.value ?? ''
}

function zonedParts(date: Date, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: APP_TIME_ZONE,
    ...options,
  }).formatToParts(date)
}

/** `13 Oct 2026, 2:30 PM WAT` */
export function formatLagosDateTime(value: string | Date | number | null | undefined): string {
  const date = asDate(value)
  if (!date) return '—'
  const parts = zonedParts(date, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
  const day = part(parts, 'day')
  const month = part(parts, 'month')
  const year = part(parts, 'year')
  const hour = part(parts, 'hour')
  const minute = part(parts, 'minute')
  const dayPeriod = part(parts, 'dayPeriod').toUpperCase()
  return `${day} ${month} ${year}, ${hour}:${minute} ${dayPeriod} WAT`
}

/** Table style: `13/10/2026, 2:30:45 pm WAT` */
export function formatLagosTableDate(value: string | Date | number | null | undefined): string {
  const date = asDate(value)
  if (!date) return '—'
  const parts = zonedParts(date, {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  })
  const day = part(parts, 'day')
  const month = part(parts, 'month')
  const year = part(parts, 'year')
  const hour = part(parts, 'hour')
  const minute = part(parts, 'minute')
  const second = part(parts, 'second')
  const dayPeriod = part(parts, 'dayPeriod').toLowerCase()
  return `${day}/${month}/${year}, ${hour}:${minute}:${second} ${dayPeriod} WAT`
}

/** Modal style: `13 Oct 2026, 02:30 PM WAT` */
export function formatLagosModalDate(value: string | Date | number | null | undefined): string {
  const date = asDate(value)
  if (!date) return '—'
  const parts = zonedParts(date, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
  const day = part(parts, 'day')
  const month = part(parts, 'month')
  const year = part(parts, 'year')
  const hour = part(parts, 'hour')
  const minute = part(parts, 'minute')
  const dayPeriod = part(parts, 'dayPeriod').toUpperCase()
  return `${day} ${month} ${year}, ${hour}:${minute} ${dayPeriod} WAT`
}

export function formatLagosDate(value: string | Date | number | null | undefined): string {
  const date = asDate(value)
  if (!date) return '—'
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: APP_TIME_ZONE,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export function formatLagosTime(value: string | Date | number | null | undefined): string {
  const date = asDate(value)
  if (!date) return ''
  const formatted = new Intl.DateTimeFormat('en-GB', {
    timeZone: APP_TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date)
  return `${formatted.toUpperCase()} WAT`
}

export function lagosCalendarDate(value: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: APP_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(value)
}

export function lagosYear(value: Date = new Date()): number {
  return Number(
    new Intl.DateTimeFormat('en-US', {
      timeZone: APP_TIME_ZONE,
      year: 'numeric',
    }).format(value),
  )
}

export function lagosHour(value: Date = new Date()): number {
  const hour = new Intl.DateTimeFormat('en-US', {
    timeZone: APP_TIME_ZONE,
    hour: 'numeric',
    hourCycle: 'h23',
  }).format(value)
  const parsed = Number(hour)
  return parsed === 24 ? 0 : parsed
}

/** Label for a `YYYY-MM-DD` calendar date that is already in Africa/Lagos. */
export function formatLagosCalendarLabel(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate)
  if (!match) return isoDate
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)
}
