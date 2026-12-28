"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import Home2Header from "@/features/home-2/home-2-header";
import { toast } from "sonner";
import {
  useResendOtp,
  useResendResetOtp,
  useVerifyOtp,
  useVerifyResetOtp,
} from "@/queries/auth";
import LoaderBtn from "@/components/global/loader-btn/loader-btn";
import {
  OTP_RESEND_COOLDOWN_SECONDS,
  clearOtpCooldown,
  getOtpCooldownRemaining,
  startOtpCooldown,
} from "@/lib/otp-cooldown";
import { getPostLoginPath, syncAdminRbacStorage } from "@/lib/auth/post-login-path";

function getRemainingSecondsFromError(message?: string) {
  if (!message) return null;
  const match = message.match(/wait\s+(\d+)\s*s/i);
  if (!match) return null;
  const seconds = Number(match[1]);
  return Number.isFinite(seconds) && seconds > 0 ? seconds : null;
}

export default function VerifyOtpForm() {
  const [otp, setOtp] = useState("");
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get("email")?.trim().toLowerCase() ?? null;
  const type = searchParams.get("type");
  const shouldAutoResend = searchParams.get("resend") === "1";
  const isResetFlow = type === "reset";
  const isAdminInvite = type === "admin";
  const cooldownType = isResetFlow ? "reset" : "register";
  const verifyOtpMutation = useVerifyOtp();
  const verifyResetOtpMutation = useVerifyResetOtp();
  const [timer, setTimer] = useState(0);
  const resendOtpMutation = useResendOtp();
  const resendResetOtpMutation = useResendResetOtp();
  const resendMutation = isResetFlow ? resendResetOtpMutation : resendOtpMutation;
  const autoResendAttempted = useRef(false);

  const applyCooldown = (seconds: number) => {
    if (!email) {
      setTimer(Math.max(0, seconds));
      return;
    }
    startOtpCooldown(email, cooldownType, seconds);
    setTimer(getOtpCooldownRemaining(email, cooldownType));
  };

  // Restore remaining cooldown after refresh / remount.
  useEffect(() => {
    if (!email) {
      setTimer(0);
      return;
    }

    const remaining = getOtpCooldownRemaining(email, cooldownType);
    setTimer(remaining);
  }, [email, cooldownType]);

  useEffect(() => {
    if (timer <= 0) return;

    const timeout = setTimeout(() => {
      if (!email) {
        setTimer((prev) => (prev <= 1 ? 0 : prev - 1));
        return;
      }

      const remaining = getOtpCooldownRemaining(email, cooldownType);
      setTimer(remaining);
    }, 1000);

    return () => clearTimeout(timeout);
  }, [timer, email, cooldownType]);

  const handleResend = async () => {
    if (!email) return;

    try {
      const res = await resendMutation.mutateAsync({ email });

      toast.dismiss();
      toast.success(res.message || "OTP resent");
      setOtp("");
      applyCooldown(OTP_RESEND_COOLDOWN_SECONDS);
    } catch (error: any) {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        "Failed to resend OTP";

      const remaining = getRemainingSecondsFromError(message);
      if (remaining) {
        applyCooldown(remaining);
      }

      toast.dismiss();
      toast.error(message);
    }
  };

  useEffect(() => {
    if (!shouldAutoResend || !email || autoResendAttempted.current) return;

    autoResendAttempted.current = true;

    void (async () => {
      try {
        const res = isResetFlow
          ? await resendResetOtpMutation.mutateAsync({ email })
          : await resendOtpMutation.mutateAsync({ email });
        toast.dismiss();
        toast.success(res.message || "OTP resent");
        setOtp("");
        applyCooldown(OTP_RESEND_COOLDOWN_SECONDS);
      } catch (error: any) {
        const message =
          error?.response?.data?.message ||
          error?.message ||
          "Failed to resend OTP";

        const remaining = getRemainingSecondsFromError(message);
        if (remaining) {
          applyCooldown(remaining);
        }

        toast.dismiss();
        toast.error(message);
      } finally {
        const params = new URLSearchParams(window.location.search);
        params.delete("resend");
        const next = params.toString();
        router.replace(next ? `/verify-otp?${next}` : "/verify-otp");
      }
    })();
    // Intentionally run once on mount when redirected from unverified login.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shouldAutoResend, email, isResetFlow]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email) {
      toast.dismiss();
      toast.error("Email is missing");
      return;
    }

    const cleanOtp = otp.trim();
    if (!cleanOtp) {
      toast.dismiss();
      toast.error("Enter OTP");
      return;
    }

    if (cleanOtp.length < 6) {
      toast.dismiss();
      toast.error("Please enter complete 6-digit OTP");
      return;
    }

    try {
      let res;

      if (isResetFlow) {
        res = await verifyResetOtpMutation.mutateAsync({
          email: email,
          code: cleanOtp,
        });

        toast.dismiss();
        toast.success(res.message || "OTP verified");
        clearOtpCooldown(email, cooldownType);

        router.push(`/reset-password?email=${encodeURIComponent(email)}`);
      } else {
        res = await verifyOtpMutation.mutateAsync({
          email,
          code: cleanOtp,
        });

        toast.dismiss();
        toast.success(res.message || "Account verified");
        clearOtpCooldown(email, cooldownType);

        const dest = getPostLoginPath(res.role, res.accessToken);
        if (isAdminInvite || dest === "/admin") {
          if (!res.accessToken) {
            toast.error("Verification did not create an admin session. Enter the code again.");
            return;
          }
          syncAdminRbacStorage("/admin", res.role, res.accessToken);
          window.location.replace("/admin");
          return;
        }

        window.location.replace("/dashboard");
      }
    } catch (error: any) {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        "OTP verification failed";

      toast.dismiss();
      toast.error(message);
    }
  };

  return (
    <div className="u-page relative overflow-hidden flex flex-col">
      <Home2Header />

      <div className="relative overflow-hidden bg-[radial-gradient(circle_at_top_left,rgba(212,240,255,0.95),rgba(232,235,255,0.95)_42%,rgba(223,247,246,0.9)_100%)] flex items-center justify-center min-h-[calc(100dvh-80px)]">
        <div className="u-page-orbs" aria-hidden />
        <Card className="u-card u-anim-fade-up relative w-full max-w-md shadow-[0_24px_70px_rgba(23,23,23,0.08)] border-[#f0eeee] rounded-[32px] bg-white/90">
          <CardContent className="p-8">
            <form onSubmit={handleVerify} className="space-y-6">
              <div>
                <p className="mb-3 text-xs font-black uppercase tracking-[0.28em] text-[#ff5a57]">
                  OTP verification
                </p>
                <h1 className="text-3xl font-black tracking-[-0.05em] text-[#171717]">Verify Your Identity</h1>

                <p className="text-sm text-[#77777c] mt-2">
                  Enter the 6-digit OTP sent to your email.
                </p>
              </div>

              <div className="flex justify-start">
                <InputOTP
                  maxLength={6}
                  value={otp}
                  onChange={(val) => setOtp(val.replace(/\D/g, ""))}
                >
                  <InputOTPGroup className="flex gap-2">
                    {[0, 1, 2, 3, 4, 5].map((i) => (
                      <InputOTPSlot
                        key={i}
                        index={i}
                        className="w-10 h-10 sm:w-12 sm:h-12 text-center text-lg font-black bg-[#f7f7f8] border border-transparent rounded-2xl focus:border-[#ff5a57] focus:ring-[#ff5a57]"
                      />
                    ))}
                  </InputOTPGroup>
                </InputOTP>
              </div>

              <LoaderBtn
                type="submit"
                className="w-full rounded-full h-12 text-base font-black cursor-pointer bg-gradient-to-r from-[#ff6b68] via-[#f45ca0] to-[#a855f7] hover:opacity-95"
                disabled={
                  verifyOtpMutation.isPending ||
                  verifyResetOtpMutation.isPending
                }
                loading={
                  verifyOtpMutation.isPending ||
                  verifyResetOtpMutation.isPending
                }
              >
                Verify
              </LoaderBtn>

              <p className="text-xs text-muted-foreground uppercase tracking-wide">
                Didn't receive the code?{" "}
                {timer > 0 ? (
                  <span className="text-gray-400 font-semibold">
                    Resend in {timer}s
                  </span>
                ) : (
                  <LoaderBtn
                    type="button"
                    onClick={handleResend}
                    disabled={resendMutation.isPending}
                    className="bg-transparent! border-none! shadow-none! p-0 h-auto text-[#ff5a57] hover:underline cursor-pointer"
                  >
                    Resend OTP
                    {resendMutation.isPending}
                  </LoaderBtn>
                )}
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
