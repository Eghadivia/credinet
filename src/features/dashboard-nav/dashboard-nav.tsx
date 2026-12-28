"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  Bell,
  ChevronDown,
  CreditCard,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Wallet,
} from "lucide-react";
import { useCurrentUser, useLogout } from "@/queries/auth";
import { useWallet } from "@/queries/wallet";
import { usePathname } from "next/navigation";
import { getBrowserAuthToken } from "@/lib/auth/get-browser-auth-token";
import { isTokenValid } from "@/lib/auth/is-token-valid";
import { redirectToLoginAfterAuthFailure } from "@/lib/auth/clear-client-session";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

/** Exact brand colors from CrediNet design screenshots */
export const CN = {
  sidebar: "#0B014A",
  pageBg: "#F5F5F7",
  coral: "#F85E5E",
  pink: "#DA2574",
  magenta: "#E13F86",
  purple: "#A144F7",
  purpleDeep: "#841DE6",
  green: "#22C782",
  greenEnd: "#31CE8B",
  indigo: "#3132E2",
  indigoEnd: "#393BE8",
  sky: "#3CC0FE",
  skyEnd: "#65CFFF",
  cream: "#FEF7DD",
  successfulFrom: "#C580FF",
  successfulTo: "#9B3EEF",
  welcomeRed: "#E13F86",
  gradient:
    "linear-gradient(90deg, #F85E5E 0%, #E04485 45%, #A144F7 100%)",
} as const;

function CrediNetLogo({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <svg
        width="36"
        height="36"
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden
      >
        {/* speed lines */}
        <path
          d="M2 12h7M1 18h9M2 24h7"
          stroke="#F85E5E"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        {/* phone outline */}
        <rect
          x="12"
          y="4"
          width="18"
          height="28"
          rx="4"
          stroke="white"
          strokeWidth="2"
        />
        {/* N circle */}
        <circle cx="21" cy="18" r="6.5" fill="#F85E5E" />
        <text
          x="21"
          y="22"
          textAnchor="middle"
          fill="white"
          fontSize="10"
          fontWeight="700"
          fontFamily="var(--pjs), sans-serif"
        >
          N
        </text>
      </svg>
      <span className="text-[20px] font-bold tracking-[-0.02em]">
        <span className="text-white">Credi</span>
        <span className="text-[#F85E5E]">Net</span>
      </span>
    </div>
  );
}

function DashboardGridIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden>
      <rect x="1" y="1" width="7" height="7" rx="1.5" fill="#F85E5E" />
      <rect x="12" y="1" width="7" height="7" rx="1.5" fill="#F85E5E" />
      <rect x="1" y="12" width="7" height="7" rx="1.5" fill="#F85E5E" />
      <rect x="12" y="12" width="7" height="7" rx="1.5" fill="#F85E5E" />
    </svg>
  );
}

const navItems = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Purchase", href: "/payments", icon: CreditCard },
  { label: "Fund Wallet", href: "/wallet", icon: Wallet },
  { label: "History", href: "/transaction-history", icon: History },
  { label: "Settings", href: "/settings", icon: Settings },
] as const;

function pageTitleFromPath(pathname: string) {
  if (pathname.startsWith("/wallet")) return "Fund Wallet";
  if (pathname.startsWith("/payments")) return "Purchase";
  if (pathname.startsWith("/transaction-history")) return "History";
  if (pathname.startsWith("/settings")) return "Settings";
  if (pathname.startsWith("/payment-success")) return "Purchase Success";
  return "Dashboard";
}

function formatNaira(amount: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

type DashboardNavProps = {
  children?: ReactNode;
  title?: string;
};

export default function DashboardNav({ children, title }: DashboardNavProps) {
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const logoutMutation = useLogout();
  const { data: user, isError } = useCurrentUser();
  const { data: wallet } = useWallet();
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (pathname.startsWith("/payment-success")) return;
    const token = getBrowserAuthToken();
    if (!isTokenValid(token) || isError) {
      redirectToLoginAfterAuthFailure("/login?force=1");
    }
  }, [isError, pathname]);

  const walletBalance = Number(wallet?.balance ?? 0);
  const pageTitle = title ?? pageTitleFromPath(pathname);
  const firstName = user?.firstName || "User";

  const handleLogoutClick = () => {
    setIsProfileOpen(false);
    setShowLogoutModal(true);
  };

  const confirmLogout = () => {
    logoutMutation.mutate(undefined, {
      onSuccess: () => {
        setShowLogoutModal(false);
        toast("You have been logged out successfully");
      },
    });
  };

  const isActive = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard";
    return pathname.startsWith(href);
  };

  const navLinks = useMemo(
    () =>
      navItems.map((item) => {
        const Icon = item.icon;
        const active = isActive(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-3 rounded-2xl px-4 py-3 text-[14px] font-medium transition",
              active
                ? "text-white shadow-[0_10px_24px_rgba(248,94,94,0.35)]"
                : "text-white/90 hover:bg-white/10",
            )}
            style={active ? { background: CN.gradient } : undefined}
          >
            <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} />
            {item.label}
          </Link>
        );
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pathname],
  );

  const sidebar = (
    <div className="flex h-full flex-col px-4 py-7">
      <Link href="/dashboard" className="mb-12 px-1">
        <CrediNetLogo />
      </Link>

      <nav className="flex flex-col gap-1.5">{navLinks}</nav>

      <button
        type="button"
        onClick={handleLogoutClick}
        className="mt-auto flex items-center gap-3 rounded-2xl px-4 py-3 text-[14px] font-medium text-white/90 transition hover:bg-white/10"
      >
        <LogOut className="h-[18px] w-[18px]" strokeWidth={1.75} />
        Logout
      </button>
    </div>
  );

  return (
    <>
      <div className="flex min-h-screen" style={{ background: CN.pageBg }}>
        <aside
          className="fixed inset-y-0 left-0 z-40 hidden w-[240px] lg:block"
          style={{ background: CN.sidebar }}
        >
          {sidebar}
        </aside>

        <div className="flex min-h-screen w-full flex-col lg:pl-[240px]">
          <header className="sticky top-0 z-30 bg-white">
            <div className="flex h-[76px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
              <div className="flex items-center gap-3">
                <Sheet>
                  <SheetTrigger asChild>
                    <button
                      type="button"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#ECEEF3] text-[#27272a] lg:hidden"
                      aria-label="Open menu"
                    >
                      <Menu className="h-5 w-5" />
                    </button>
                  </SheetTrigger>
                  <SheetContent
                    side="left"
                    className="h-full w-[86%] max-w-[280px] border-0 p-0 text-white"
                    style={{ background: CN.sidebar }}
                  >
                    {sidebar}
                  </SheetContent>
                </Sheet>

                <div className="flex items-center gap-2.5">
                  {pathname.startsWith("/wallet") ? (
                    <Wallet
                      className="h-5 w-5 text-[#F85E5E]"
                      strokeWidth={2}
                    />
                  ) : pathname.startsWith("/payments") ||
                  pathname.startsWith("/payment-success") ? (
                    <CreditCard
                      className="h-5 w-5 text-[#F85E5E]"
                      strokeWidth={2}
                    />
                  ) : pathname.startsWith("/transaction-history") ? (
                    <History
                      className="h-5 w-5 text-[#F85E5E]"
                      strokeWidth={2}
                    />
                  ) : pathname.startsWith("/settings") ? (
                    <Settings
                      className="h-5 w-5 text-[#F85E5E]"
                      strokeWidth={2}
                    />
                  ) : (
                    <DashboardGridIcon />
                  )}
                  <h1 className="text-[22px] font-bold tracking-[-0.02em] text-black">
                    {pageTitle}
                  </h1>
                </div>
              </div>

              <div className="flex items-center gap-4 sm:gap-5">
                {/* <button
                  type="button"
                  className="relative inline-flex h-10 w-10 items-center justify-center text-[#1F2937] transition hover:opacity-70"
                  aria-label="Notifications"
                >
                  <Bell className="h-5 w-5" strokeWidth={1.75} />
                  <span className="absolute right-[9px] top-[9px] h-2 w-2 rounded-full bg-[#F85E5E]" />
                </button> */}

                <Link
                  href="/wallet"
                  className="hidden items-center gap-4 rounded-[14px] py-2.5 pl-4 pr-2.5 text-white sm:flex"
                  style={{
                    background: CN.gradient,
                    boxShadow: "0 10px 24px rgba(248, 94, 94, 0.28)",
                  }}
                >
                  <div className="leading-tight">
                    <p className="text-[15px] font-bold tabular-nums">
                      {formatNaira(walletBalance)}
                    </p>
                    <p className="text-[11px] font-medium text-white/90">
                      Wallet Balance
                    </p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/25">
                    <Wallet className="h-5 w-5" strokeWidth={1.75} />
                  </div>
                </Link>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setIsProfileOpen(!isProfileOpen)}
                    className="flex items-center gap-2.5"
                  >
                    <div
                      className="flex h-11 w-11 items-center justify-center rounded-full text-sm font-bold text-white"
                      style={{ background: CN.gradient }}
                    >
                      {firstName.charAt(0)}
                    </div>
                    <div className="hidden text-left sm:block">
                      <p className="text-[15px] font-bold leading-tight text-black">
                        {firstName}
                      </p>
                      <p className="text-[12px] font-medium text-[#9CA3AF]">
                        Premium User
                      </p>
                    </div>
                    <ChevronDown className="hidden h-4 w-4 text-[#6B7280] sm:block" />
                  </button>

                  {isProfileOpen && (
                    <div className="absolute right-0 z-10 mt-3 w-52 rounded-2xl border border-[#ECEEF3] bg-white p-2 shadow-[0_18px_50px_rgba(23,23,23,0.10)]">
                      <Link
                        href="/settings"
                        onClick={() => setIsProfileOpen(false)}
                        className="flex items-center gap-2 rounded-xl px-4 py-3 text-gray-700 transition hover:bg-[#FFF0F6] hover:text-[#F85E5E]"
                      >
                        <Settings className="h-4 w-4" />
                        Settings
                      </Link>
                      <button
                        type="button"
                        onClick={handleLogoutClick}
                        className="flex w-full items-center gap-2 rounded-xl px-4 py-3 text-gray-700 transition hover:bg-[#FFF0F6] hover:text-[#F85E5E]"
                      >
                        <LogOut className="h-4 w-4" />
                        Logout
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </header>

          <div className="flex-1">{children}</div>
        </div>
      </div>

      <Dialog open={showLogoutModal} onOpenChange={setShowLogoutModal}>
        <DialogContent className="rounded-3xl border-[#ECEEF3]">
          <DialogHeader>
            <DialogTitle>Confirm Logout</DialogTitle>
          </DialogHeader>

          <p className="text-gray-600">Are you sure you want to logout?</p>

          <DialogFooter className="mt-4">
            <Button
              variant="outline"
              onClick={() => setShowLogoutModal(false)}
              className="rounded-full md:w-45"
            >
              Cancel
            </Button>

            <Button
              onClick={confirmLogout}
              disabled={logoutMutation.isPending}
              className="rounded-full font-bold text-white hover:opacity-95 md:w-45"
              style={{ background: CN.gradient }}
            >
              {logoutMutation.isPending ? "Logging out..." : "Yes, Logout"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
