'use client'

import React from 'react'

import { AdminSessionGate } from '@/components/admin/layout/admin-session-gate'
import { AdminShell } from '@/components/admin/layout/admin-shell'
import { AdminRbacProvider } from '@/context/admin-rbac-provider'

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminSessionGate>
      <AdminRbacProvider>
        <AdminShell>{children}</AdminShell>
      </AdminRbacProvider>
    </AdminSessionGate>
  )
}
