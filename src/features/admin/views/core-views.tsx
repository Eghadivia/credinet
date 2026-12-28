'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'

import { AdminPageHeader } from '@/components/admin/layout/admin-page-header'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { AuthService } from '@/services/auth.api'
import { getRoleLabel } from '@/lib/admin/rbac'
import { normalizeAdminRbacRole } from '@/lib/auth/post-login-path'
import { useAdminMe, useAdminNotifications } from '@/queries/admin'
import { formatLagosTime } from '@/lib/time/lagos'

export function AdminSettingsView() {
  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="Settings"
        description="Configure admin experience and platform defaults — static controls for now."
        breadcrumbs={[
          { label: 'Admin', href: '/admin' },
          { label: 'Settings' },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="rounded-2xl border-zinc-200/80 bg-white shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg text-zinc-900">Security</CardTitle>
            <CardDescription className="text-zinc-600">Session and authentication posture</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between rounded-xl border border-zinc-200 bg-zinc-50/40 p-4">
              <div>
                <p className="text-sm font-semibold text-zinc-900">Require MFA for admins</p>
                <p className="text-xs text-zinc-600">Adds TOTP on sensitive actions</p>
              </div>
              <Switch defaultChecked />
            </div>
            <div className="flex items-center justify-between rounded-xl border border-zinc-200 bg-zinc-50/40 p-4">
              <div>
                <p className="text-sm font-semibold text-zinc-900">IP allowlist</p>
                <p className="text-xs text-zinc-600">Restrict admin access to known IPs</p>
              </div>
              <Switch />
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-zinc-200/80 bg-white shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg text-zinc-900">Notifications</CardTitle>
            <CardDescription className="text-zinc-600">Operational alerts to admin emails</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="ops-email">Operations email</Label>
              <Input id="ops-email" defaultValue="ops@credinet.ng" className="h-11 rounded-xl" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="finance-email">Finance email</Label>
              <Input id="finance-email" defaultValue="finance@credinet.ng" className="h-11 rounded-xl" />
            </div>
            <Button className="primary_bg rounded-xl text-white hover:bg-red-600">Save changes</Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export function AdminProfileView() {
  const meQuery = useAdminMe(true)
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isUpdating, setIsUpdating] = useState(false)
  const [isChangingPassword, setIsChangingPassword] = useState(false)

  useEffect(() => {
    if (meQuery.data) {
      setFirstName(meQuery.data.firstName || '')
      setLastName(meQuery.data.lastName || '')
      setEmail(meQuery.data.email || '')
      setPhone(meQuery.data.phone || '')
    }
  }, [meQuery.data])

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!firstName.trim() || !lastName.trim()) {
      toast.error('First name and last name are required')
      return
    }

    try {
      setIsUpdating(true)
      await AuthService.updateProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim(),
      })
      toast.success('Admin profile updated successfully')
      meQuery.refetch()
    } catch (err: any) {
      toast.error(err.message || 'Failed to update profile')
    } finally {
      setIsUpdating(false)
    }
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentPassword) {
      toast.error('Please enter your current password')
      return
    }
    if (!newPassword || newPassword.length < 6) {
      toast.error('New password must be at least 6 characters')
      return
    }
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match')
      return
    }

    try {
      setIsChangingPassword(true)
      await AuthService.changePassword(currentPassword, newPassword)
      toast.success('Password updated successfully')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err: any) {
      toast.error(err.message || 'Failed to change password')
    } finally {
      setIsChangingPassword(false)
    }
  }

  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="Admin profile"
        description="Manage your account profile and password security."
        breadcrumbs={[
          { label: 'Admin', href: '/admin' },
          { label: 'Profile' },
        ]}
      />

      {meQuery.isError ? (
        <p className="text-sm text-rose-600">Could not load profile. Check your session and admin role.</p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="rounded-2xl border-zinc-200/80 bg-white shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg text-zinc-900">Personal details</CardTitle>
            <CardDescription className="text-zinc-600">Update your basic profile information.</CardDescription>
          </CardHeader>
          <CardContent>
            {meQuery.isLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-11 w-full" />
                <Skeleton className="h-11 w-full" />
                <Skeleton className="h-11 w-full" />
              </div>
            ) : (
              <form onSubmit={handleUpdateProfile} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="firstName">First name</Label>
                    <Input
                      id="firstName"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="h-11 rounded-xl"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lastName">Last name</Label>
                    <Input
                      id="lastName"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="h-11 rounded-xl"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="adminEmail">Email address</Label>
                  <Input
                    id="adminEmail"
                    type="email"
                    value={email}
                    disabled
                    className="h-11 rounded-xl bg-zinc-50"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="adminPhone">Phone number</Label>
                  <Input
                    id="adminPhone"
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="h-11 rounded-xl"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Role</Label>
                  <Input
                    readOnly
                    value={
                      getRoleLabel(
                        normalizeAdminRbacRole(String(meQuery.data?.role ?? '')) ?? 'admin',
                      )
                    }
                    className="h-11 rounded-xl bg-zinc-50"
                  />
                </div>
                <Button
                  className="primary_bg rounded-xl text-white hover:bg-red-600"
                  type="submit"
                  disabled={isUpdating}
                >
                  {isUpdating ? 'Saving...' : 'Update profile'}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-zinc-200/80 bg-white shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg text-zinc-900">Change password</CardTitle>
            <CardDescription className="text-zinc-600">Ensure your account uses a strong password.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleChangePassword} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="currentPassword">Current password</Label>
                <Input
                  id="currentPassword"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="h-11 rounded-xl"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="newPassword">New password</Label>
                <Input
                  id="newPassword"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  className="h-11 rounded-xl"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm new password</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className="h-11 rounded-xl"
                />
              </div>
              <Button
                className="primary_bg rounded-xl text-white hover:bg-red-600"
                type="submit"
                disabled={isChangingPassword}
              >
                {isChangingPassword ? 'Updating...' : 'Change password'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export function AdminNotificationsView() {
  const notificationsQuery = useAdminNotifications(true)
  const items = notificationsQuery.data ?? []

  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="Notifications"
        description="From `GET /admin/notifications`."
        breadcrumbs={[
          { label: 'Admin', href: '/admin' },
          { label: 'Notifications' },
        ]}
      />

      {notificationsQuery.isError ? (
        <p className="text-sm text-rose-600">Could not load notifications.</p>
      ) : null}

      <div className="space-y-3">
        {notificationsQuery.isLoading ? (
          <Skeleton className="h-32 w-full rounded-2xl" />
        ) : items.length === 0 ? (
          <p className="text-sm text-zinc-600">No notifications.</p>
        ) : (
          items.map((n, idx) => {
            const title = String(n.title ?? n.message ?? `Notice ${idx + 1}`)
            const body = String(n.body ?? n.message ?? '')
            const time =
              n.createdAt && !Number.isNaN(Date.parse(n.createdAt))
                ? formatLagosTime(n.createdAt)
                : ''
            const key = String(n.id ?? title + idx)
            return (
              <Card key={key} className="rounded-2xl border-zinc-200/80 bg-white shadow-sm">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-3">
                    <CardTitle className="text-base text-zinc-900">{title}</CardTitle>
                    {time ? <span className="text-xs text-zinc-400">{time}</span> : null}
                  </div>
                  {body && body !== title ? <CardDescription className="text-zinc-600">{body}</CardDescription> : null}
                </CardHeader>
                <CardContent>
                  <Button variant="outline" className="rounded-xl border-zinc-200" type="button" disabled>
                    Mark as read
                  </Button>
                </CardContent>
              </Card>
            )
          })
        )}
      </div>
    </div>
  )
}

export function AdminLoginDemoView() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col justify-center space-y-8">
      <div className="text-center">
        <p className="text-sm font-semibold text-primary">CrediNet Admin</p>
        <h1 className="mt-2 text-3xl font-bold text-zinc-900">Sign in (UI demo)</h1>
        <p className="mt-2 text-sm text-zinc-600">
          This route is a static design surface. Your app&apos;s real auth remains at{' '}
          <Link className="font-semibold text-primary underline" href="/login">
            /login
          </Link>
          .
        </p>
      </div>

      <Card className="rounded-[28px] border-zinc-200/80 bg-white/90 shadow-xl backdrop-blur">
        <CardHeader>
          <CardTitle className="text-xl text-zinc-900">Admin credentials</CardTitle>
          <CardDescription className="text-zinc-600">Mock fields only — no authentication performed here.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Email</Label>
            <Input placeholder="admin@credinet.ng" className="h-12 rounded-xl bg-zinc-50" />
          </div>
          <div className="space-y-2">
            <Label>Password</Label>
            <Input type="password" placeholder="••••••••" className="h-12 rounded-xl bg-zinc-50" />
          </div>
          <Button className="h-12 w-full primary_bg rounded-xl text-base font-semibold text-white hover:bg-red-600">
            Continue
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
