'use client'

import { FormEvent, useEffect, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { toast } from 'sonner'

import Home2Header from '@/features/home-2/home-2-header'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import LoaderBtn from '@/components/global/loader-btn/loader-btn'
import PasswordSecurityChecklist from '@/components/auth/password-security-checklist'
import { getApiBaseUrl } from '@/lib/api/get-api-url'
import { clearClientAuthSession } from '@/lib/auth/clear-client-session'
import { isStrongPassword } from '@/lib/password-rules'
import { AdminApiService } from '@/services/admin.api'

const ROLE_LABEL: Record<string, string> = {
  CREDINET_ADMIN: 'CrediNet Admin',
  EXEC_ADMIN: 'Executive Admin',
}

export default function AcceptAdminInvitation({ token }: { token: string }) {
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [role, setRole] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [loadingPreview, setLoadingPreview] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const preview = await AdminApiService.previewInvitation(token)
        if (cancelled) return
        setEmail(preview.email)
        setName(preview.name)
        setRole(preview.role)
      } catch (err: unknown) {
        const message =
          (err as { response?: { data?: { message?: string } }; message?: string })?.response?.data
            ?.message ||
          (err as { message?: string })?.message ||
          'This invitation is not valid'
        if (!cancelled) setError(message)
      } finally {
        if (!cancelled) setLoadingPreview(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [token])

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (password !== confirmPassword) {
      toast.error('Passwords do not match')
      return
    }
    if (!isStrongPassword(password)) {
      toast.error('Password does not meet security requirements')
      return
    }
    setSubmitting(true)
    try {
      const result = await AdminApiService.acceptInvitation(token, {
        password,
        confirmPassword,
        termsAccepted: true,
      })
      toast.success(result.message || 'Verification code sent')
      try {
        const base = getApiBaseUrl()
        if (base) {
          await fetch(`${base.replace(/\/$/, '')}/auth/logout`, {
            method: 'POST',
            credentials: 'include',
          })
        }
      } catch {
        /* The invitee must not keep a previous admin session. */
      }
      clearClientAuthSession()
      window.location.assign(
        `/verify-otp?email=${encodeURIComponent(result.email || email)}&type=admin`,
      )
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } }; message?: string })?.response?.data
          ?.message ||
        (err as { message?: string })?.message ||
        'Could not continue this invitation'
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="u-page relative flex flex-col overflow-hidden">
      <Home2Header />
      <div className="relative flex min-h-[calc(100dvh-80px)] items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_top_left,rgba(212,240,255,0.95),rgba(232,235,255,0.95)_42%,rgba(223,247,246,0.9)_100%)]">
        <div className="u-page-orbs" aria-hidden />
        <Card className="u-card u-anim-fade-up relative w-full max-w-md rounded-[32px] border-[#f0eeee] bg-white/90 shadow-[0_24px_70px_rgba(23,23,23,0.08)]">
          <CardContent className="p-8">
            {loadingPreview ? (
              <p className="text-sm text-[#77777c]">Checking your invitation…</p>
            ) : error ? (
              <div>
                <h1 className="text-3xl font-black tracking-[-0.05em] text-[#171717]">Invitation unavailable</h1>
                <p className="mt-3 text-sm text-[#77777c]">{error}</p>
              </div>
            ) : (
              <form onSubmit={onSubmit} className="space-y-5">
                <div>
                  <p className="mb-3 text-xs font-black uppercase tracking-[0.28em] text-[#ff5a57]">
                    Admin invitation
                  </p>
                  <h1 className="text-3xl font-black tracking-[-0.05em] text-[#171717]">Set your password</h1>
                  <p className="mt-2 text-sm text-[#77777c]">
                    {name ? `Hello ${name}. ` : ''}
                    You are joining as {ROLE_LABEL[role] || 'an admin'}. Choose a password, then verify the code sent to your email.
                  </p>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground" htmlFor="invite-email">
                    Email
                  </label>
                  <Input
                    id="invite-email"
                    value={email}
                    readOnly
                    className="h-12 rounded-2xl border-transparent bg-[#f7f7f8]"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground" htmlFor="invite-password">
                    Password
                  </label>
                  <div className="relative">
                    <Input
                      id="invite-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      required
                      className="h-12 rounded-2xl border-transparent bg-[#f7f7f8] pr-12 focus-visible:border-[#ff5a57] focus-visible:ring-0"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      className="absolute right-4 top-1/2 -translate-y-1/2"
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground" htmlFor="invite-confirm">
                    Confirm password
                  </label>
                  <div className="relative">
                    <Input
                      id="invite-confirm"
                      type={showConfirm ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      required
                      className="h-12 rounded-2xl border-transparent bg-[#f7f7f8] pr-12 focus-visible:border-[#ff5a57] focus-visible:ring-0"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm((value) => !value)}
                      className="absolute right-4 top-1/2 -translate-y-1/2"
                    >
                      {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                <PasswordSecurityChecklist password={password} />

                <LoaderBtn
                  type="submit"
                  loading={submitting}
                  disabled={submitting}
                  className="h-12 w-full cursor-pointer rounded-full bg-gradient-to-r from-[#ff6b68] via-[#f45ca0] to-[#a855f7] text-base font-black hover:opacity-95"
                >
                  Continue to OTP
                </LoaderBtn>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
