'use client'

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'

import { ADMIN_NAV, getRequiredAdminPermission } from '@/data/mock/admin-nav-config'
import { getBrowserAuthToken } from '@/lib/auth/get-browser-auth-token'
import { decodeJwtPayload } from '@/lib/auth/jwt-payload'
import {
  ADMIN_RBAC_STORAGE_KEY,
  extractRolesFromJwtPayload,
  normalizeAdminRbacRole,
} from '@/lib/auth/post-login-path'
import { filterNavByRole, getRoleLabel, roleHasPermission } from '@/lib/admin/rbac'
import { useAdminMe } from '@/queries/admin'
import type { AdminNavItem, AdminPermission, AdminRoleId } from '@/types/admin'

const ROLES: AdminRoleId[] = ['super_admin', 'admin', 'credinet_admin', 'exec_admin']

type AdminRbacContextValue = {
  role: AdminRoleId
  setRole: (role: AdminRoleId) => void
  roleLabel: string
  availableRoles: AdminRoleId[]
  navItems: AdminNavItem[]
  can: (permission: AdminPermission) => boolean
  allowedForPath: (pathname: string) => boolean
}

const AdminRbacContext = createContext<AdminRbacContextValue | null>(null)

function roleFromAccessToken(): AdminRoleId | null {
  if (typeof window === 'undefined') return null
  const token = getBrowserAuthToken()
  if (!token) return null
  const payload = decodeJwtPayload(token)
  if (!payload) return null
  for (const candidate of extractRolesFromJwtPayload(payload)) {
    const mapped = normalizeAdminRbacRole(candidate)
    if (mapped) return mapped
  }
  return null
}

export function AdminRbacProvider({ children }: { children: React.ReactNode }) {
  const [role, setRoleState] = useState<AdminRoleId>(
    () => roleFromAccessToken() ?? 'credinet_admin',
  )
  const meQuery = useAdminMe(true)

  /** Prefer backend role from `/admin/me` so JWT / real logins match permissions and sidebar. */
  useEffect(() => {
    const raw = meQuery.data?.role
    if (!raw) return
    const mapped = normalizeAdminRbacRole(String(raw))
    if (!mapped) return
    setRoleState(mapped)
    if (typeof window !== 'undefined') {
      localStorage.setItem(ADMIN_RBAC_STORAGE_KEY, mapped)
    }
  }, [meQuery.data?.role])

  const setRole = useCallback((next: AdminRoleId) => {
    setRoleState(next)
    if (typeof window !== 'undefined') {
      localStorage.setItem(ADMIN_RBAC_STORAGE_KEY, next)
    }
  }, [])

  const navItems = useMemo(() => filterNavByRole(ADMIN_NAV, role), [role])

  const can = useCallback(
    (permission: AdminPermission) => roleHasPermission(role, permission),
    [role],
  )

  const allowedForPath = useCallback(
    (path: string) => {
      const required = getRequiredAdminPermission(path)
      return roleHasPermission(role, required)
    },
    [role],
  )

  const value = useMemo(
    () => ({
      role,
      setRole,
      roleLabel: getRoleLabel(role),
      availableRoles: ROLES,
      navItems,
      can,
      allowedForPath,
    }),
    [role, setRole, navItems, can, allowedForPath],
  )

  return <AdminRbacContext.Provider value={value}>{children}</AdminRbacContext.Provider>
}

export function useAdminRbac() {
  const ctx = useContext(AdminRbacContext)
  if (!ctx) {
    throw new Error('useAdminRbac must be used within AdminRbacProvider')
  }
  return ctx
}
