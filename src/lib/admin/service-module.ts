import type { ApiServiceType } from '@/types/admin-api'
import { lagosCalendarDate } from '@/lib/time/lagos'

export type ServiceManagementModule = 'all' | 'airtime' | 'databundle' | 'electricity' | 'cable' | 'education'

export type ServiceTxModule = Exclude<ServiceManagementModule, 'all'>

/** Query `type` param for `GET /admin/transactions` per service hub */
export const MODULE_API_TYPE: Record<ServiceTxModule, ApiServiceType> = {
  airtime: 'AIRTIME',
  databundle: 'DATA',
  electricity: 'ELECTRICITY',
  cable: 'CABLE',
  education: 'EDUCATION',
}

export function moduleToApiType(module: ServiceTxModule): ApiServiceType {
  return MODULE_API_TYPE[module]
}

export function isServiceTxModule(m: ServiceManagementModule): m is ServiceTxModule {
  return m !== 'all'
}

export function moduleTitle(module: ServiceManagementModule): string {
  if (module === 'all') return 'Service Management'
  if (module === 'airtime') return 'Airtime services'
  if (module === 'databundle') return 'Data bundle services'
  if (module === 'electricity') return 'Electricity services'
  if (module === 'education') return 'Education services'
  return 'Cable TV services'
}

/** `YYYY-MM-DD` in Africa/Lagos */
export function todayDateInputValue(): string {
  return lagosCalendarDate()
}

/** Calendar-day bounds for the API. The backend treats `YYYY-MM-DD` as Africa/Lagos. */
export function dayBoundsIso(dateInput: string): { from: string; to: string } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateInput)
  if (!match) {
    const today = todayDateInputValue()
    return { from: today, to: today }
  }
  return { from: dateInput, to: dateInput }
}

export function formatDisplayDate(dateInput: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateInput)
  if (!match) return dateInput
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'UTC',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)
}
