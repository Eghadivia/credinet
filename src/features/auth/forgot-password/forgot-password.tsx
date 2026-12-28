"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import Home2Header from "@/features/home-2/home-2-header";
import { useForgotPassword } from "@/queries/auth";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import LoaderBtn from "@/components/global/loader-btn/loader-btn";
import { startOtpCooldown } from "@/lib/otp-cooldown";


export default function ForgotPassword() {
  const router = useRouter();
  const [email, setEmail] = useState("");  
  const forgotPasswordMutation = useForgotPassword();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const normalizedEmail = email.trim().toLowerCase();
      const res = await forgotPasswordMutation.mutateAsync({
        emailOrPhone: normalizedEmail,
      });

      toast.success(res.message || "OTP sent successfully");
      startOtpCooldown(normalizedEmail, "reset");
      router.push(
        `/verify-otp?email=${encodeURIComponent(normalizedEmail)}&type=reset`,
      );
    } catch (error: any) {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        "Failed to send OTP";

      toast.error(message);
    }
  };

  return (
    <div className="u-page relative overflow-hidden">
      <Home2Header />

      <div className="relative overflow-hidden bg-[radial-gradient(circle_at_top_left,rgba(212,240,255,0.95),rgba(232,235,255,0.95)_42%,rgba(223,247,246,0.9)_100%)] flex items-center justify-center min-h-[calc(100dvh-80px)]">
        <div className="u-page-orbs" aria-hidden />
        <div className="u-card u-anim-fade-up relative w-full max-w-lg p-8">
          <p className="mb-3 text-xs font-black uppercase tracking-[0.28em] text-[#ff5a57]">
            Password help
          </p>
          <h1 className="text-4xl font-black tracking-[-0.05em] text-[#171717] mb-3">
            Forgot Password
          </h1>

          <p className="text-base text-[#1c1c1c] mb-8">
            Enter your registered email address and we’ll send you a one-time
            password (OTP) to reset your password.
          </p>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="text-sm font-semibold text-[#1c1c1c] mb-3">
                Email Address
              </label>

              <Input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-12 mt-2 rounded-2xl bg-[#f7f7f8] border-transparent focus-visible:ring-0 focus-visible:border-[#ff5a57] placeholder:text-sm text-neutral-600 mb-2"
                required
              />
            </div>

            <LoaderBtn
              type="submit"
              disabled={forgotPasswordMutation.isPending}
                loading={forgotPasswordMutation.isPending}
              className="w-full h-12 rounded-full text-base font-black bg-gradient-to-r from-[#ff6b68] via-[#f45ca0] to-[#a855f7] text-white hover:bg-[#ee1c25] cursor-pointer"
            >
              Send OTP
            </LoaderBtn>
          </form>

          <p className="mt-6 text-xs text-muted-foreground text-center">
            
            <Link
              href="/login"
              className="text-[#ff5a57] font-black hover:underline ml-1 cursor-pointer"
            >
              Back to Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
