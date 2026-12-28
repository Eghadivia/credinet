'use client'

import { FormEvent, useState } from 'react'
import { Mail, RotateCcw, Send, Shield, Trash2, UserRound } from 'lucide-react'

import { AdminPageHeader } from '@/components/admin/layout/admin-page-header'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import {
  useAdminInvitations,
  useCreateAdminInvitation,
  useDeleteAdminInvitation,
  useResendAdminInvitation,
  useRevokeAdminInvitation,
} from '@/queries/admin'
import type { AdminInvitation, InvitableAdminRole } from '@/types/admin-api'
import { formatLagosDateTime } from '@/lib/time/lagos'
import { cn } from '@/lib/utils'

const ROLE_LABEL: Record<string, string> = {
  CREDINET_ADMIN: 'CrediNet Admin',
  EXEC_ADMIN: 'Executive Admin',
  SUPER_ADMIN: 'Super Admin',
  ADMIN: 'Admin',
}

const STATUS_STYLE: Record<string, string> = {
  PENDING: 'bg-amber-50 text-amber-700 ring-amber-200',
  ACCEPTED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  EXPIRED: 'bg-orange-50 text-orange-700 ring-orange-200',
  REVOKED: 'bg-rose-50 text-rose-700 ring-rose-200',
}

const ROLE_STYLE: Record<string, string> = {
  CREDINET_ADMIN: 'bg-violet-50 text-violet-700 ring-violet-200',
  EXEC_ADMIN: 'bg-sky-50 text-sky-700 ring-sky-200',
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  return (parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')
}

function StatusPill({ status }: { status: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ring-1',
        STATUS_STYLE[status] ?? 'bg-zinc-100 text-zinc-600 ring-zinc-200',
      )}
    >
      {status}
    </span>
  )
}

export function AdminInviteForm() {
  const createInvite = useCreateAdminInvitation()
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<InvitableAdminRole>('CREDINET_ADMIN')
  const [expiresInHours, setExpiresInHours] = useState('48')

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    const hours = Number(expiresInHours)
    createInvite.mutate(
      {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        role,
        expiresInHours: Number.isFinite(hours) && hours > 0 ? hours : 48,
      },
      {
        onSuccess: () => {
          setFirstName('')
          setLastName('')
          setEmail('')
          setRole('CREDINET_ADMIN')
          setExpiresInHours('48')
        },
      },
    )
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4 md:grid-cols-2">
      <div className="space-y-2">
        <Label htmlFor="invite-first-name">First name</Label>
        <Input
          id="invite-first-name"
          value={firstName}
          onChange={(event) => setFirstName(event.target.value)}
          required
          minLength={1}
          placeholder="John"
          className="h-11 rounded-xl border-zinc-200 bg-zinc-50/80"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="invite-last-name">Last name</Label>
        <Input
          id="invite-last-name"
          value={lastName}
          onChange={(event) => setLastName(event.target.value)}
          required
          minLength={1}
          placeholder="Doe"
          className="h-11 rounded-xl border-zinc-200 bg-zinc-50/80"
        />
      </div>
      <div className="space-y-2 md:col-span-2">
        <Label htmlFor="invite-email">Email</Label>
        <Input
          id="invite-email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
          placeholder="john@example.com"
          className="h-11 rounded-xl border-zinc-200 bg-zinc-50/80"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="invite-role">Admin role</Label>
        <select
          id="invite-role"
          value={role}
          onChange={(event) => setRole(event.target.value as InvitableAdminRole)}
          className="flex h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50/80 px-3 text-sm text-zinc-900"
        >
          <option value="CREDINET_ADMIN">CrediNet Admin</option>
          <option value="EXEC_ADMIN">Executive Admin</option>
        </select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="invite-hours">Expires in (hours)</Label>
        <Input
          id="invite-hours"
          type="number"
          min={1}
          max={168}
          value={expiresInHours}
          onChange={(event) => setExpiresInHours(event.target.value)}
          className="h-11 rounded-xl border-zinc-200 bg-zinc-50/80"
        />
      </div>
      <div className="md:col-span-2">
        <Button
          type="submit"
          disabled={createInvite.isPending}
          className="h-11 rounded-full bg-gradient-to-r from-[#ff6b68] via-[#f45ca0] to-[#a855f7] px-6 font-semibold hover:opacity-95"
        >
          <Send className="h-4 w-4" />
          {createInvite.isPending ? 'Sending…' : 'Send invitation'}
        </Button>
      </div>
    </form>
  )
}

export function AdminInvitationsView() {
  const invitations = useAdminInvitations(true)
  const resend = useResendAdminInvitation()
  const revoke = useRevokeAdminInvitation()
  const remove = useDeleteAdminInvitation()
  const [pendingDelete, setPendingDelete] = useState<AdminInvitation | null>(null)
  const rows = invitations.data ?? []

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Admin invitations"
        description="Invite a CrediNet Admin or an Executive Admin. Super Admin accounts cannot be invited."
        breadcrumbs={[
          { label: 'Admin', href: '/admin' },
          { label: 'Invitations' },
        ]}
      />

      <Card className="overflow-hidden rounded-3xl border-zinc-200/80 bg-white shadow-sm">      
        <CardContent className="p-6 sm:p-8">
          <div className="mb-6 flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-zinc-900">Send an invitation</h2>
              <p className="mt-1 text-sm text-zinc-500">
                The invitee gets an email link, sets a password, then verifies the OTP. They cannot change the role.
              </p>
            </div>
          </div>
          <AdminInviteForm />
        </CardContent>
      </Card>

      <Card className="overflow-hidden rounded-3xl border-zinc-200/80 bg-white shadow-sm">
        <CardContent className="p-0">
          <div className="flex items-center justify-between gap-3 border-b border-zinc-100 px-6 py-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
                <UserRound className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-zinc-900">Sent invitations</h2>
                <p className="text-sm text-zinc-500">
                  {rows.length} {rows.length === 1 ? 'record' : 'records'}
                </p>
              </div>
            </div>
          </div>

          {invitations.isLoading ? (
            <div className="p-6">
              <Skeleton className="h-40 w-full rounded-2xl" />
            </div>
          ) : invitations.isError ? (
            <p className="p-6 text-sm text-rose-600">Could not load invitations.</p>
          ) : rows.length === 0 ? (
            <p className="p-6 text-sm text-zinc-500">No invitations yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-6">Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Expires</TableHead>
                  <TableHead className="pr-6 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((invitation) => {
                  const open = invitation.status === 'PENDING' || invitation.status === 'EXPIRED'
                  return (
                    <TableRow key={invitation.id} className="border-zinc-100">
                      <TableCell className="pl-6">
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-100 text-xs font-bold uppercase text-zinc-600">
                            {initials(invitation.name) || '—'}
                          </span>
                          <span className="font-medium text-zinc-900">{invitation.name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-zinc-600">{invitation.email}</TableCell>
                      <TableCell>
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ring-1',
                            ROLE_STYLE[invitation.role] ?? 'bg-zinc-100 text-zinc-600 ring-zinc-200',
                          )}
                        >
                          <Shield className="h-3 w-3" />
                          {ROLE_LABEL[invitation.role] ?? invitation.role}
                        </span>
                      </TableCell>
                      <TableCell>
                        <StatusPill status={invitation.status} />
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-zinc-600">
                        {formatLagosDateTime(invitation.expiresAt)}
                      </TableCell>
                      <TableCell className="pr-6">
                        <div className="flex justify-end gap-2">
                          {open ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="rounded-full border-zinc-200"
                              disabled={resend.isPending}
                              onClick={() => resend.mutate(invitation.id)}
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              Resend
                            </Button>
                          ) : null}
                          {open ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="rounded-full border-zinc-200"
                              disabled={revoke.isPending}
                              onClick={() => revoke.mutate(invitation.id)}
                            >
                              Revoke
                            </Button>
                          ) : null}
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="rounded-full border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                            disabled={remove.isPending}
                            onClick={() => setPendingDelete(invitation)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={Boolean(pendingDelete)} onOpenChange={(open) => !open && setPendingDelete(null)}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this invitation?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingDelete
                ? `${pendingDelete.name} (${pendingDelete.email}) will be removed. If they already joined as a CrediNet Admin or Executive Admin, that admin account is removed too so this email can be invited again.`
                : 'This invitation will be removed from the list.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="rounded-full bg-rose-600 text-white hover:bg-rose-700"
              onClick={() => {
                if (!pendingDelete) return
                remove.mutate(pendingDelete.id)
                setPendingDelete(null)
              }}
            >
              Delete record
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
