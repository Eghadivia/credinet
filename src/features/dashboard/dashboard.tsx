"use client";

import {
  ArrowRight,
  BadgeCheck,
  Headphones,
  Search,
  ShieldCheck,
  Smartphone,
  Tv,
  Wifi,
  Zap,
  Lightbulb,
  GraduationCap,
  TrendingUp,
} from "lucide-react";
import DashboardNav, { CN } from "@/features/dashboard-nav/dashboard-nav";
import ServiceCard from "@/features/dashboard/service-card";
import TransactionTable from "@/features/dashboard/transaction-table";
import { useTransactions } from "@/queries/transaction";
import { useCurrentUser } from "@/queries/auth";
import { useActiveUtilityProvider } from "@/queries/utility-provider";
import Link from "next/link";
import { useMemo } from "react";
import { formatLagosDate, lagosHour } from "@/lib/time/lagos";
import { extractElectricityDetails } from "@/lib/payments/electricity-token";

function mapStatus(
  status?: string,
): "SUCCESSFUL" | "PENDING" | "FAILED" | "REFUNDED" | "CANCELLED" | "EXPIRED" {
  const s = (status || "").toLowerCase();

  if (s.includes("success")) return "SUCCESSFUL";
  if (s.includes("cancel")) return "CANCELLED";
  if (s.includes("expire")) return "EXPIRED";
  if (s.includes("fail")) return "FAILED";
  if (s.includes("refund")) return "REFUNDED";
  if (s.includes("pend")) return "PENDING";

  return "PENDING";
}

function getIcon(type?: string) {
  const t = (type || "").toLowerCase();

  if (t.includes("airtime"))
    return <Smartphone className="h-5 w-5 text-[#FF007F]" />;
  if (t.includes("data")) return <Wifi className="h-5 w-5 text-[#8A2BE2]" />;
  if (t.includes("electric"))
    return <Lightbulb className="h-5 w-5 text-[#E91E63]" />;
  if (t.includes("tv") || t.includes("cable"))
    return <Tv className="h-5 w-5 text-[#9C27B0]" />;
  if (t.includes("educat"))
    return <GraduationCap className="h-5 w-5 text-[#FF007F]" />;

  return <Smartphone className="h-5 w-5 text-gray-500" />;
}

function getGreeting() {
  const hour = lagosHour();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

/** Decorative wave under each stat card — continuous full-width stroke (matches design). */
function CardWaveLine({
  variant = "light",
  tone = "a",
}: {
  variant?: "light" | "dark";
  tone?: "a" | "b" | "c";
}) {
  const stroke = variant === "dark" ? "#1F2937" : "#FFFFFF";
  const paths = {
    a: "M0 22 C28 18, 42 8, 62 14 C82 20, 96 28, 120 18 C144 8, 168 12, 200 20",
    b: "M0 24 C24 26, 40 6, 64 12 C88 18, 100 30, 128 16 C156 2, 176 10, 200 14",
    c: "M0 16 C30 28, 48 30, 72 18 C96 6, 118 4, 142 16 C166 28, 182 26, 200 12",
  } as const;

  return (
    <svg
      viewBox="0 0 200 36"
      preserveAspectRatio="none"
      className="mt-4 h-9 w-full"
      aria-hidden
      fill="none"
    >
      <path
        d={paths[tone]}
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={variant === "dark" ? 0.55 : 0.85}
      />
    </svg>
  );
}

export function Dashboard() {
  const { data, isLoading } = useTransactions({ limit: 24 });
  const { data: user } = useCurrentUser();
  const { data: utilityProvider } = useActiveUtilityProvider();
  const educationAvailable = utilityProvider?.educationAvailable ?? false;

  const allTransactions = data?.transactions || [];
  const summary = data?.summary;

  const transactions = allTransactions
    .slice()
    .sort(
      (a, b) =>
        new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime(),
    )
    .map((tx) => {
      const electricity = extractElectricityDetails(tx);
      return {
        id: tx.id,
        serviceType: tx.type || "Unknown",
        provider: tx.provider || "N/A",
        amount: Number(tx.amount || 0),
        dateTime: tx.createdAt || "",
        status: mapStatus(tx.status),
        failureReason: tx.failureReason ?? undefined,
        meterNumber: electricity.meterNumber ?? undefined,
        electricityToken: electricity.token ?? undefined,
        units: electricity.units ?? undefined,
        icon: getIcon(tx.type),
      };
    });

  const serviceCards = useMemo(() => {
    const cards = [
      {
        icon: <Smartphone className="h-5 w-5 text-white" />,
        title: "Airtime Recharge",
        description: "Top up mobile credits instantly",
        href: "/payments/airtime",
      },
      {
        icon: <Wifi className="h-5 w-5 text-white" />,
        title: "Data Bundle Purchase",
        description: "Stay connected anywhere",
        href: "/payments/data",
      },
      {
        icon: <Lightbulb className="h-5 w-5 text-white" />,
        title: "Electricity Bill Payment",
        description: "Power up your home",
        href: "/payments/electricity",
      },
      {
        icon: <Tv className="h-5 w-5 text-white" />,
        title: "Cable TV Subscription",
        description: "Renew your cable channels",
        href: "/payments/cable-tv",
      },
      {
        icon: <GraduationCap className="h-5 w-5 text-white" />,
        title: "Education Pins",
        description: "Buy WAEC, NECO and exam pins",
        href: "/payments/education",
      },
    ];

    if (!educationAvailable) {
      return cards.filter((card) => card.href !== "/payments/education");
    }
    return cards;
  }, [educationAvailable]);

  const firstName = user?.firstName || "User";
  const totalSpent = Number(summary?.totalSpend ?? 0);
  const successfulCount = Number(summary?.successfulCount ?? 0);
  const totalTransactions = Number(summary?.totalTransactions ?? 0);
  const lastActivity = summary?.lastActivity ?? null;
  const formatNaira = (amount: number) =>
    new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);

  const trustCards = [
    {
      icon: BadgeCheck,
      title: "Fast, Secure & Reliable",
      copy: "All transactions are processed instantly and securely.",
      bg: "linear-gradient(135deg, #DA2574 0%, #E85A9A 100%)",
    },
    {
      icon: Zap,
      title: "Instant Delivery",
      copy: "Quick & reliable",
      bg: "linear-gradient(135deg, #22C782 0%, #4AE0A0 100%)",
    },
    {
      icon: ShieldCheck,
      title: "100% Secure",
      copy: "Your security is our priority",
      bg: "linear-gradient(135deg, #3132E2 0%, #5B5CF0 100%)",
    },
    {
      icon: Headphones,
      title: "24/7 Support",
      copy: "We're here to help",
      bg: "linear-gradient(135deg, #841DE6 0%, #A855F7 100%)",
    },
  ];

  return (
    <DashboardNav title="Dashboard">
      <main className="px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
        <div className="mx-auto max-w-[1580px] space-y-5">
          {/*
            Layout from design:
            Left  = welcome banner + 3 stats (same width)
            Right = 4 feature cards stacked (full height of left)
          */}
          <div className="grid items-stretch gap-3 lg:grid-cols-[minmax(0,1fr)_260px]">
            {/* LEFT COLUMN */}
            <div className="flex min-w-0 flex-col gap-3">
              <section className="relative min-h-[240px] flex-none overflow-hidden rounded-[24px] px-6 py-8 text-white sm:min-h-[260px] sm:px-9 sm:py-9">
                <img
                  src="/assets/images/dashboard-welcome-banner.png"
                  alt=""
                  aria-hidden
                  className="pointer-events-none absolute inset-0 h-full w-full min-h-[370px]  select-none object-cover object-right"
                />
                {/* Soft left scrim so greeting text stays readable on all breakpoints */}
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B014A]/75 via-[#0B014A]/35 to-transparent md:from-[#0B014A]/55 md:via-[#0B014A]/20"
                />
                <div className="relative z-[1] max-w-[460px]">
                  <p
                    className="mb-3 text-[11px] font-bold uppercase tracking-[0.2em]"
                    style={{ color: CN.welcomeRed }}
                  >
                    Welcome to Credinet
                  </p>
                  <h2 className="text-[28px] font-bold leading-tight tracking-[-0.03em] sm:text-[36px]">
                    {getGreeting()}, {firstName}! 👋
                  </h2>
                  <p className="mt-2.5 text-[15px] text-white/70">
                    What would you like to do today?
                  </p>
                  <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                    <Link
                      href="/payments"
                      className="inline-flex h-11 items-center justify-center rounded-full px-6 text-[13px] font-semibold text-white shadow-[0_12px_28px_rgba(248,94,94,0.35)]"
                      style={{ background: CN.gradient }}
                    >
                      Make a Payment <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                    <Link
                      href="/transaction-history"
                      className="inline-flex h-11 items-center justify-center rounded-full bg-white px-6 text-[13px] font-semibold text-black transition hover:bg-[#F9FAFB]"
                    >
                      View History <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </section>

              {/* Stats — same width as welcome card above */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div
                  className="rounded-[20px] p-5 shadow-[0_8px_24px_rgba(17,17,17,0.04)]"
                  style={{ background: "#FEF9E7" }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F5D76E] text-[17px] font-bold text-black">
                      ₦
                    </div>
                    <div className="min-w-0 text-right">
                      <p className="text-[13px] font-medium text-[#6B7280]">
                        Total Spend
                      </p>
                      <p className="mt-0.5 text-[26px] font-bold tracking-[-0.03em] text-black">
                        {formatNaira(totalSpent)}
                      </p>
                      <p className="mt-0.5 text-[12px] text-[#9CA3AF]">
                        Across all transactions
                      </p>
                    </div>
                  </div>
                  <CardWaveLine variant="dark" tone="a" />
                </div>

                <div
                  className="rounded-[20px] p-5 text-white shadow-[0_8px_24px_rgba(155,62,239,0.22)]"
                  style={{
                    background:
                      "linear-gradient(135deg, #B385FF 0%, #9D64FF 100%)",
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#D4B5FF]">
                      <TrendingUp className="h-5 w-5 text-white" />
                    </div>
                    <div className="min-w-0 text-right">
                      <p className="text-[13px] font-medium text-white/85">
                        Successful
                      </p>
                      <p className="mt-0.5 text-[26px] font-bold tracking-[-0.03em]">
                        {successfulCount}
                      </p>
                      <p className="mt-0.5 text-[12px] text-white/75">
                        {totalTransactions} total transaction
                        {totalTransactions === 1 ? "" : "s"}
                      </p>
                    </div>
                  </div>
                  <CardWaveLine variant="light" tone="b" />
                </div>

                <div
                  className="rounded-[20px] p-5 text-white shadow-[0_8px_24px_rgba(60,192,254,0.25)]"
                  style={{
                    background:
                      "linear-gradient(135deg, #55CEFF 0%, #2EA5FF 100%)",
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#8FDEFF]">
                      <ShieldCheck className="h-5 w-5 text-white" />
                    </div>
                    <div className="min-w-0 text-right">
                      <p className="text-[13px] font-medium text-white/85">
                        Last Activity
                      </p>
                      <p className="mt-0.5 text-[22px] font-bold tracking-[-0.03em] uppercase">
                        {lastActivity ? mapStatus(lastActivity.status) : "None"}
                      </p>
                      <p className="mt-0.5 text-[12px] text-white/80">
                        {lastActivity
                          ? formatLagosDate(
                              lastActivity.createdAt || lastActivity.date || "",
                            )
                          : "Start your first payment"}
                      </p>
                    </div>
                  </div>
                  <CardWaveLine variant="light" tone="c" />
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN — feature cards, equal height fill */}
            <div className="flex h-full min-h-0 flex-col gap-2.5">
              {trustCards.map(({ icon: Icon, title, copy, bg }) => (
                <div
                  key={title}
                  className="flex min-h-[72px] flex-1 items-center gap-3 rounded-[16px] px-3.5 py-3 text-white shadow-[0_6px_18px_rgba(17,17,17,0.08)]"
                  style={{ background: bg }}
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/25">
                    <Icon className="h-[18px] w-[18px]" strokeWidth={2.25} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13px] font-bold leading-snug">{title}</p>
                    <p className="mt-0.5 text-[11px] font-medium leading-snug text-white/90">
                      {copy}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick actions */}
          <section>
            <h2 className="mb-4 text-[22px] font-bold text-[#111111]">
              Quick Action
            </h2>
            <div
              className={
                serviceCards.length <= 4
                  ? "grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4"
                  : "grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
              }
            >
              {serviceCards.map((card) => (
                <ServiceCard key={card.title} {...card} />
              ))}
            </div>
          </section>

          {/* Recent transactions */}
          {isLoading ? (
            <section>
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="text-[22px] font-bold text-black">
                  Recent Transactions
                </h2>
              </div>
              <div className="rounded-[16px] border border-[#E8E8EE] bg-white p-6">
                <p className="text-[#888888]">Loading transactions...</p>
              </div>
            </section>
          ) : transactions.length > 0 ? (
            <section>
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="text-[22px] font-bold text-black">
                  Recent Transactions
                </h2>
                <Link
                  href="/transaction-history"
                  className="inline-flex items-center gap-1.5 text-[13px] font-semibold underline-offset-2 hover:underline"
                  style={{ color: "#FF5A5F" }}
                >
                  View all history <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
              <TransactionTable
                transactions={transactions.slice(0, 5)}
                pageSize={5}
                showPagination={false}
              />
            </section>
          ) : (
            <section>
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="text-[22px] font-bold text-black">
                  Recent Transactions
                </h2>
                <Link
                  href="/transaction-history"
                  className="inline-flex items-center gap-1.5 text-[13px] font-semibold"
                  style={{ color: "#FF5A5F" }}
                >
                  View all history <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
              <div className="rounded-[16px] border border-[#E8E8EE] bg-white p-6">
                <div className="flex min-h-52 flex-col items-center justify-center text-center">
                  <div
                    className="mb-5 flex h-20 w-20 items-center justify-center rounded-[24px]"
                    style={{ background: "#F3E5FF", color: CN.purple }}
                  >
                    <Search className="h-9 w-9" />
                  </div>
                  <h3 className="text-lg font-bold text-black">
                    No transactions yet
                  </h3>
                  <p className="mt-2 max-w-sm text-sm leading-6 text-[#888888]">
                    You haven&apos;t made any transactions yet. Your recent
                    transactions will appear here.
                  </p>
                  <Link
                    href="/payments"
                    className="mt-5 inline-flex h-11 items-center justify-center rounded-full px-7 text-sm font-bold text-white shadow-[0_12px_28px_rgba(255,90,95,0.28)]"
                    style={{ background: CN.gradient }}
                  >
                    Make Your First Transaction
                  </Link>
                </div>
              </div>
            </section>
          )}
        </div>
      </main>
    </DashboardNav>
  );
}
