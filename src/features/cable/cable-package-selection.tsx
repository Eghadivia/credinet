"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import { useCablePlans, useInitiateCablePayment } from "@/queries/cable";
import { CablePlanDto } from "@/services/cable.service";
import { toast } from "sonner";
import { CN } from "@/features/dashboard-nav/dashboard-nav";
import type { CableProvider } from "@/features/cable/select-cable-provider";
import PaymentStepBanner from "@/features/payments/payment-step-banner";
import {
  goToPurchaseResult,
  isWalletFundingError,
  redirectToFundWallet,
} from "@/lib/payments/payment-return";

function formatPrice(price: number | string) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(price));
}

/** Strip trailing "N4,400" style amounts from provider package names. */
function packageTitle(name: string) {
  return name.replace(/\s*N[\d,]+(?:\.\d+)?$/i, "").trim() || name;
}

function packageKey(pkg: CablePlanDto) {
  return `${pkg.code}|${pkg.name}|${pkg.price}`;
}

export default function CablePackageSelection({
  provider,
  smartCard,
  customerName,
  verifiedPlans,
  onBack,
}: {
  provider: CableProvider;
  smartCard: string;
  customerName?: string;
  customerNumber?: string;
  currentBouquet?: string;
  verifiedPlans?: CablePlanDto[];
  onBack: () => void;
}) {
  const hasVerifiedPlans = Boolean(verifiedPlans?.length);
  const { data, isLoading } = useCablePlans(provider.id, !hasVerifiedPlans);
  const packages = hasVerifiedPlans ? verifiedPlans! : (data?.data ?? []);
  const [selected, setSelected] = useState<CablePlanDto | null>(null);
  const initiatePaymentMutation = useInitiateCablePayment();

  const providerLabel = provider.shortName;

  const sortedPackages = useMemo(
    () => [...packages].sort((a, b) => Number(a.price) - Number(b.price)),
    [packages],
  );

  const handlePayment = async () => {
    if (!selected) {
      toast.error("Please select a package");
      return;
    }

    try {
      const res = await initiatePaymentMutation.mutateAsync({
        provider: provider.id,
        smartcardNumber: smartCard,
        amount: selected.price,
        productCode: selected.code,
        serviceId: provider.serviceId,
      });

      toast.success("Processing purchase...");
      goToPurchaseResult(res.reference);
    } catch (error: any) {
      if (isWalletFundingError(error)) {
        redirectToFundWallet();
        return;
      }
      toast.error(
        error?.response?.data?.message || "Failed to complete purchase",
      );
    }
  };

  return (
    <div className="w-full pb-28 sm:pb-24">
      <PaymentStepBanner
        eyebrow="Cable Package"
        title="Select Subscription Package"
        subtitle={`Pick a bouquet for ${customerName || "this smartcard"} and continue to payment.`}
      />

      <div className="mb-6 flex w-full items-center justify-between gap-4 rounded-[20px] border border-[#ECEEF3] bg-white px-5 py-4 shadow-[0_8px_24px_rgba(17,17,17,0.05)]">
        <div className="flex min-w-0 items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full">
            <div
              className="flex h-full w-full items-center justify-center text-[11px] font-bold text-white uppercase tracking-tight px-1 text-center select-none"
              style={{ background: CN.gradient }}
            >
              {providerLabel.slice(0, 5).toUpperCase()}
            </div>
          </div>
          <div className="min-w-0">
            <p className="truncate text-[15px] font-bold text-[#111111]">
              {customerName || "Subscriber"}
              <span className="font-medium text-[#9CA3AF]"> · </span>
              {providerLabel}
            </p>
            <p className="mt-0.5 truncate text-[13px] text-[#6B7280]">
              Smartcard {smartCard}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="shrink-0 text-[14px] font-semibold transition hover:opacity-80"
          style={{ color: CN.coral }}
        >
          Change
        </button>
      </div>

      {!hasVerifiedPlans && isLoading ? (
        <div className="rounded-[20px] border border-[#ECEEF3] bg-white px-6 py-14 text-center text-[14px] text-[#6B7280]">
          Loading packages…
        </div>
      ) : sortedPackages.length === 0 ? (
        <div className="rounded-[20px] border border-[#ECEEF3] bg-white px-6 py-14 text-center text-[14px] text-[#6B7280]">
          No packages available for this provider.
        </div>
      ) : (
        <>
          <div className="mb-4">
            <h3 className="text-[16px] font-bold text-[#111111]">
              Available packages
            </h3>
            <p className="mt-0.5 text-[13px] text-[#6B7280]">
              {sortedPackages.length} options · sorted by price
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {sortedPackages.map((pkg) => {
              const isActive =
                selected != null && packageKey(selected) === packageKey(pkg);
              const title = packageTitle(pkg.name);

              return (
                <div
                  key={packageKey(pkg)}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelected(pkg)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelected(pkg);
                    }
                  }}
                  className={[
                    "relative flex cursor-pointer flex-col rounded-[18px] border bg-white p-4 text-left shadow-[0_8px_24px_rgba(17,17,17,0.04)] transition hover:-translate-y-0.5 hover:border-[#F85E5E] hover:shadow-[0_14px_32px_rgba(17,17,17,0.08)]",
                    isActive
                      ? "border-[#F85E5E] shadow-[0_12px_28px_rgba(248,94,94,0.12)]"
                      : "border-[#ECEEF3]",
                  ].join(" ")}
                  aria-pressed={isActive}
                >
                  {isActive ? (
                    <div
                      aria-hidden
                      className="absolute inset-x-0 top-0 h-1 rounded-t-[18px]"
                      style={{ background: CN.gradient }}
                    />
                  ) : null}

                  <div className="flex items-start justify-between gap-3">
                    <span className="inline-flex rounded-full bg-[#F5F5F7] px-2.5 py-1 text-[11px] font-semibold text-[#6B7280]">
                      {pkg.monthsPaidFor} month
                      {Number(pkg.monthsPaidFor) === 1 ? "" : "s"}
                    </span>
                    <span
                      className={[
                        "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                        isActive ? "border-transparent" : "border-[#D1D5DB]",
                      ].join(" ")}
                      style={isActive ? { background: CN.coral } : undefined}
                      aria-hidden
                    >
                      {isActive ? (
                        <Check className="h-3 w-3 text-white" strokeWidth={3} />
                      ) : null}
                    </span>
                  </div>

                  <p className="mt-3 text-[15px] font-bold leading-snug tracking-[-0.02em] text-[#111111]">
                    {title}
                  </p>

                  <div className="mt-3 border-t border-[#F0F0F4] pt-3">
                    <p
                      className="text-[20px] font-bold tracking-[-0.03em]"
                      style={{ color: isActive ? CN.coral : "#111111" }}
                    >
                      {formatPrice(pkg.price)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Always-visible checkout dock (fixed — sticky fails after a long grid) */}
      {sortedPackages.length > 0 ? (
        <div className="fixed inset-x-0 bottom-0 z-40 lg:left-[240px]">
          <div className="border-t border-[#ECEEF3] bg-white/95 px-4 py-3 shadow-[0_-12px_40px_rgba(17,17,17,0.1)] backdrop-blur-md sm:px-6 lg:px-8">
            <div className="mx-auto flex w-full max-w-[1580px] flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#9CA3AF]">
                  {selected ? "Total payable" : "Select a package"}
                </p>
                <p className="mt-0.5 truncate text-[18px] font-bold tracking-[-0.02em] text-[#111111]">
                  {selected ? formatPrice(selected.price) : "₦0.00"}
                </p>
                <p className="truncate text-[13px] text-[#6B7280]">
                  {selected
                    ? `${packageTitle(selected.name)} · ${selected.monthsPaidFor} month${Number(selected.monthsPaidFor) === 1 ? "" : "s"}`
                    : "Choose a bouquet above to continue"}
                </p>
              </div>
              <button
                type="button"
                disabled={!selected || initiatePaymentMutation.isPending}
                onClick={handlePayment}
                className="inline-flex h-11 w-full shrink-0 items-center justify-center gap-2 rounded-full px-7 text-[13px] font-semibold text-white shadow-[0_12px_28px_rgba(247,72,89,0.35)] transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none sm:w-auto"
                style={{ background: CN.gradient }}
              >
                {initiatePaymentMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                    Processing…
                  </>
                ) : (
                  <>
                    Proceed to Payment
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
