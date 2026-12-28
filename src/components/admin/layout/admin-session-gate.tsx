'use client'

import { useEffect, useState } from 'react'
import Cookies from 'js-cookie'

import { decodeJwtPayload } from '@/lib/auth/jwt-payload'
import {
  extractRolesFromJwtPayload,
  isAdminPortalRole,
} from '@/lib/auth/post-login-path'

function readAdminAccessToken() {
  if (typeof window === 'undefined') return null
  const token =
    Cookies.get('accessToken')?.trim() ||
    Cookies.get('token')?.trim() ||
    localStorage.getItem('token')?.trim() ||
    ''
  if (!token) return null
  const payload = decodeJwtPayload(token)
  if (!payload || payload.type !== 'access') return null
  const exp = Number(payload.exp)
  if (!Number.isFinite(exp) || exp * 1000 <= Date.now()) return null
  if (!extractRolesFromJwtPayload(payload).some(isAdminPortalRole)) return null
  return token
}

/**
 * Admin pages stay blank until a real admin access token is present.
 * A missing, expired, dummy, or customer token never renders the dashboard.
 */
export function AdminSessionGate({ children }: { children: React.ReactNode }) {
  const [allowed, setAllowed] = useState(false)

  useEffect(() => {
    const token = readAdminAccessToken()
    if (!token) {
      const payload = decodeJwtPayload(
        Cookies.get('accessToken') || Cookies.get('token') || localStorage.getItem('token') || '',
      )
      const hasCustomerSession =
        payload?.type === 'access' &&
        Number(payload.exp) * 1000 > Date.now() &&
        !extractRolesFromJwtPayload(payload).some(isAdminPortalRole)
      window.location.replace(hasCustomerSession ? '/dashboard' : '/login')
      return
    }
    setAllowed(true)
  }, [])

  if (!allowed) return null
  return <>{children}</>
}
