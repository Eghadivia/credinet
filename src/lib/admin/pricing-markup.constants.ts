/** Fallback education exam bodies when VTU catalog is unavailable. */
export const EDUCATION_MARKUP_FALLBACKS = [
  { slug: 'nabteb', name: 'NABTEB' },
  { slug: 'neco', name: 'NECO' },
  { slug: 'waec', name: 'WAEC' },
  { slug: 'waec_registration', name: 'WAEC Registration PIN' },
] as const

export const AIRTIME_MARKUP_FALLBACKS = ['MTN', 'Airtel', 'Glo', '9mobile'] as const
export const DATA_MARKUP_FALLBACKS = ['MTN', 'Airtel', 'Glo', '9mobile'] as const
export const CABLE_MARKUP_FALLBACKS = ['DSTV', 'GOTV', 'Startimes'] as const
