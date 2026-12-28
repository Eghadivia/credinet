"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Input } from "@/components/ui/input";
import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { LoginFormData, loginSchema } from "@/schemas/auth.schema";
import { useForm } from "react-hook-form";
import { useSignIn } from "@/queries/auth";
import { toast } from "@/components/ui/sonner";
import LoaderBtn from "@/components/global/loader-btn/loader-btn";
import Home2Header from "@/features/home-2/home-2-header";
import { clearClientAuthSession, persistClientAuthSession } from "@/lib/auth/clear-client-session";
import { getPostLoginPath, syncAdminRbacStorage } from "@/lib/auth/post-login-path";
import { scheduleAccessTokenRefresh } from "@/lib/auth/schedule-access-token-refresh";
import { getApiBaseUrl } from "@/lib/api/get-api-url";
import {
  hasPaymentGatewayReturnParams,
  peekPendingPaymentRef,
  paymentSuccessHrefFromSearch,
} from "@/lib/payments/payment-return";

const DUMMY_ADMIN_CREDENTIALS = {
  role: "admin",
  email: "test@yopmail.com",
  password: "test@123#",
  /** Not a JWT — only for local UI smoke tests. */
  token: "test-admin-token",
} as const;

const DUMMY_LOGINS_ENABLED = process.env.NEXT_PUBLIC_ENABLE_DUMMY_ADMIN_LOGIN === "true";

export function LoginForm() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false); 
  const [errorMsg, setErrorMsg] = useState("");

  /** After refresh failure we land with ?force=1; clear client + server cookies before removing the query. */
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);

    if (hasPaymentGatewayReturnParams(params)) {
      router.replace(paymentSuccessHrefFromSearch(params));
      return;
    }

    const pendingRef = peekPendingPaymentRef();
    if (pendingRef) {
      router.replace(
        `/payment-success?tx_ref=${encodeURIComponent(pendingRef)}`,
      );
      return;
    }

    if (params.get("force") !== "1") return;

    let cancelled = false;
    clearClientAuthSession();

    void (async () => {
      try {
        const base = getApiBaseUrl();
        if (base) {
          const logoutUrl = `${base.replace(/\/$/, "")}/auth/logout`;
          await fetch(logoutUrl, {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
          });
        }
      } catch {
        /* session may already be invalid */
      }
      if (!cancelled) {
        router.replace("/login");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [router]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      emailOrPhone: "",
      password: "",
      rememberMe: true,
    },
  });
const { mutate: signIn, isPending: pending} = useSignIn();


  const onSubmit = (data: LoginFormData) => {
  setErrorMsg("");

  const email = data.emailOrPhone.trim().toLowerCase();
  /** Super Admin must use the real API — a former dummy shortcut used the same email/password and overwrote cookies with `test-super-admin-token`. */
  const matchedDummyAdmin =
    DUMMY_LOGINS_ENABLED &&
    DUMMY_ADMIN_CREDENTIALS.email === email &&
    DUMMY_ADMIN_CREDENTIALS.password === data.password
      ? DUMMY_ADMIN_CREDENTIALS
      : undefined;

  // Optional dev-only fake Admin (no JWT). Super Admin is always `signIn` → real JWT.
  if (matchedDummyAdmin) {
    const fakeToken = matchedDummyAdmin.token;

    persistClientAuthSession(fakeToken, undefined, undefined, {
      resetActivity: true,
    });

    toast.success("Admin (dummy) login — not a real JWT");

        const path = getPostLoginPath(matchedDummyAdmin.role, fakeToken);
    syncAdminRbacStorage(path, matchedDummyAdmin.role, fakeToken);
    window.location.replace(path);

    return;
  }

  // ✅ NORMAL LOGIN API — email always sent lowercase
  signIn(
    {
      emailOrPhone: email,
      password: data.password,
      rememberMe: data.rememberMe ?? true,
    },
    {
      onSuccess: (res) => {
        toast.success(res.message || "Login successful");

        if (!res?.accessToken) {
          toast.error(
            "Login succeeded but no access token was found in the response. Cookies were not set, so APIs will return 401. Ask backend to return a JWT in the JSON body (e.g. accessToken, access_token, or token), or document the exact field name.",
          );
          return;
        }

        persistClientAuthSession(
          res.accessToken,
          {
            accessTokenCreatedAt: res.accessTokenCreatedAt,
            accessTokenExpiresAt: res.accessTokenExpiresAt,
            refreshTokenCreatedAt: res.refreshTokenCreatedAt,
            refreshTokenExpiresAt: res.refreshTokenExpiresAt,
          },
          (res as any).refreshToken,
          { resetActivity: true },
        );
        scheduleAccessTokenRefresh({
          accessTokenExpiresAt: res.accessTokenExpiresAt,
        });

        const path = getPostLoginPath(res.role, res.accessToken);
        syncAdminRbacStorage(path, res.role, res.accessToken);
        window.location.replace(path);
      },

      onError: (error: any) => {
        const message =
          error?.response?.data?.message ||
          error?.message ||
          "Login failed";

        const isUnverified =
          typeof message === "string" &&
          message.toLowerCase().includes("account not verified");

        if (isUnverified) {
          toast.info("Please verify your account with the OTP sent to your email.");
          window.location.assign(
            `/verify-otp?email=${encodeURIComponent(email)}&resend=1`,
          );
          return;
        }

        setErrorMsg(message);
      },
    }
  );
};
return (
    <div className="u-page relative overflow-hidden">
      <Home2Header />

      <main className="relative overflow-hidden bg-[radial-gradient(circle_at_top_left,rgba(212,240,255,0.95),rgba(232,235,255,0.95)_42%,rgba(223,247,246,0.9)_100%)] flex items-center justify-center min-h-[calc(100dvh-80px)]">
        <div className="u-page-orbs" aria-hidden />

        <div className="relative w-full px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <div className="u-card u-anim-fade-up mx-auto w-full max-w-xl p-6 sm:p-8">
                <p className="mb-3 text-xs font-black uppercase tracking-[0.28em] text-[#ff5a57]">
                  Welcome back
                </p>
                <h1 className="text-3xl sm:text-5xl font-black tracking-[-0.05em] text-[#171717] mb-2">
                  Log in
                </h1>
                <p className="text-sm sm:text-base text-[#1c1c1c] mb-8 mt-2">
                  Use your email/phone and password to continue.
                </p>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-[#1c1c1c] mb-3">
                      Email or phone
                    </label>
                    <Input
                      type="email"
                      placeholder="Enter your email or phone"
                      {...register("emailOrPhone")}
                      className="h-12 mt-1 rounded-2xl bg-[#f7f7f8] border border-transparent focus-visible:ring-0 focus-visible:border-[#ff5a57] placeholder:text-sm text-neutral-900"
                    />

                    {errors.emailOrPhone && (
                      <p className="text-xs text-red-500 mt-1">
                        {errors.emailOrPhone.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-[#1c1c1c] mb-3">
                      Password
                    </label>

                    <div className="relative">
                      <Input
                        type={showPassword ? "text" : "password"}
                        placeholder="••••••••"
                        {...register("password")}
                        className="h-12 mt-1 rounded-2xl bg-[#f7f7f8] border border-transparent focus-visible:ring-0 focus-visible:border-[#ff5a57] placeholder:text-sm text-neutral-900 pr-12"
                      />

                      {errors.password && (
                        <p className="text-xs text-red-500 mt-1">
                          {errors.password.message}
                        </p>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-2 text-neutral-500 hover:text-neutral-800 hover:bg-white transition"
                      >
                        {showPassword ? (
                          <EyeOff className="w-5 h-5" />
                        ) : (
                          <Eye className="w-5 h-5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {errorMsg && (
                    <p className="text-sm text-red-500 font-medium">{errorMsg}</p>
                  )}

                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 text-sm text-[#1c1c1c] font-medium cursor-pointer select-none">
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-neutral-300 accent-[#ff5a57]"
                        {...register("rememberMe")}
                      />
                      Remember me
                    </label>
                    <Link
                      href="/forgot-password"
                      className="text-sm text-[#1c1c1c] font-medium hover:underline"
                    >
                      Forgot password?
                    </Link>
                  </div>

                  <div className="flex items-center justify-end">
                    <Link
                      href="/signup"
                    className="text-sm font-black text-[#ff5a57] hover:underline"
                    >
                      Create account
                    </Link>
                  </div>

                  <LoaderBtn
                    type="submit"
                    disabled={pending}
                    loading={pending}
                    className="w-full h-12 rounded-full text-base font-black mt-2 bg-linear-to-r from-[#ff6b68] via-[#f45ca0] to-[#a855f7] hover:opacity-95 cursor-pointer"
                  >
                    Login
                  </LoaderBtn>
                </form>

                <p className="mt-6 text-xs text-[#1c1c1c]">
                  By continuing you agree to our{" "}
                  <Link href="/terms" className="underline hover:text-neutral-800">
                    Terms
                  </Link>{" "}
                  and{" "}
                  <Link href="/privacy" className="underline hover:text-neutral-800">
                    Privacy Policy
                  </Link>
                  .
                </p>
          </div>
        </div>
      </main>
    </div>
  );
}
