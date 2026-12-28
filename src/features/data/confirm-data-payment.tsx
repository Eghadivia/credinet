"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import { ArrowRight, ShieldCheck } from "lucide-react";
import type { NetworkProvider } from "@/types/airtime";
import { SelectedDataPlan } from "@/types/data.type";
import { CN } from "@/features/dashboard-nav/dashboard-nav";
import PaymentStepBanner from "@/features/payments/payment-step-banner";

function formatMoney(amount: number) {
  return `₦${amount.toLocaleString()}`;
}

function DetailRow({
  label,
  value,
  last = false,
}: {
  label: string;
  value: ReactNode;
  last?: boolean;
}) {
  return (
    <div
      className={[
        "flex items-center justify-between gap-4 px-4 py-3.5 text-[14px]",
        last ? "" : "border-b border-[#F0F0F3]",
      ].join(" ")}
    >
      <span className="text-[#9CA3AF]">{label}</span>
      <div className="min-w-0 text-right font-semibold text-[#111111]">
        {value}
      </div>
    </div>
  );
}

export default function ConfirmDataPayment({
  selectedProvider,
  phoneNumber,
  selectedPlan,
  serviceFee = 0,
  onConfirm,
  onEditDetails,
  isLoading = false,
}: {
  selectedProvider: NetworkProvider;
  phoneNumber: string;
  selectedPlan: SelectedDataPlan;
  serviceFee?: number;
  onConfirm: () => void;
  onEditDetails: () => void;
  isLoading?: boolean;
}) {
  const total = selectedPlan.price + serviceFee;

  return (
    <div className="w-full">
      <PaymentStepBanner
        eyebrow="Confirmation"
        title="Review & Pay"
        subtitle="Confirm your data purchase details before proceeding to payment."
      >
        <div className="mt-4 hidden items-center gap-3 rounded-[16px] border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm sm:inline-flex">
          <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-white">
            <Image
              src={selectedProvider.logo}
              alt={selectedProvider.name}
              width={24}
              height={24}
              className="h-6 w-6 object-contain"
            />
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-white/60">
              Provider
            </p>
            <p className="text-[13px] font-bold text-white">
              {selectedProvider.name}
            </p>
          </div>
        </div>
      </PaymentStepBanner>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(280px,0.85fr)]">
        {/* Left — transaction details */}
        <div className="overflow-hidden rounded-[20px] border border-[#ECEEF3] bg-white shadow-[0_8px_24px_rgba(17,17,17,0.05)]">
          <div className="flex items-center gap-3 border-b border-[#F0F0F4] px-5 py-4">
            <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border border-[#F0F0F4] bg-[#FAFAFA] sm:hidden">
              <Image
                src={selectedProvider.logo}
                alt={selectedProvider.name}
                width={26}
                height={26}
                className="h-6.5 w-6.5 object-contain"
              />
            </div>
            <div>
              <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-[#111111]">
                Transaction Details
              </p>
              <p className="text-[12px] text-[#6B7280]">
                Review the information below
              </p>
            </div>
          </div>

          <div className="px-2 py-1 sm:px-3">
            <DetailRow label="Service" value="Data Bundle" />
            <DetailRow label="Provider" value={selectedProvider.name} />
            <DetailRow label="Recipient" value={phoneNumber} />
            <DetailRow
              label="Selected Plan"
              value={`${selectedPlan.size} · ${selectedPlan.validity}`}
              last
            />
          </div>
        </div>

        {/* Right — amount + CTA */}
        <div className="flex flex-col overflow-hidden rounded-[20px] border border-[#ECEEF3] bg-white shadow-[0_8px_24px_rgba(17,17,17,0.05)]">
          <div
            className="px-5 py-5 text-white"
            style={{ background: CN.gradient }}
          >
            <p className="text-[12px] font-semibold text-white/85">
              Total Amount Payable
            </p>
            <p className="mt-1 text-[34px] font-bold tracking-[-0.04em]">
              {formatMoney(total)}
            </p>
            <p className="mt-1 text-[12px] text-white/75">
              Inclusive of all taxes
            </p>
          </div>

          <div className="flex flex-1 flex-col px-5 py-4">
            <div className="space-y-2.5 text-[13px]">
              <div className="flex items-center justify-between text-[#6B7280]">
                <span>Plan Amount</span>
                <span className="font-semibold text-[#111111]">
                  {formatMoney(selectedPlan.price)}
                </span>
              </div>
              <div className="flex items-center justify-between text-[#6B7280]">
                <span>Service Fee</span>
                <span className="font-semibold text-[#111111]">
                  {formatMoney(serviceFee)}
                </span>
              </div>
            </div>

            <div className="mt-4 flex items-start gap-2.5 rounded-[12px] bg-[#F9FAFB] px-3 py-3">
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0"
                style={{ color: CN.coral }}
                strokeWidth={1.75}
              />
              <p className="text-[12px] leading-4 text-[#6B7280]">
                Payment secured with our 100% security guarantee.
              </p>
            </div>

            <div className="mt-auto space-y-3 pt-5">
              <button
                type="button"
                onClick={onConfirm}
                disabled={isLoading}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full text-[13px] font-semibold text-white shadow-[0_12px_28px_rgba(247,72,89,0.35)] transition hover:opacity-95 disabled:opacity-50"
                style={{ background: CN.gradient }}
              >
                {isLoading ? "Processing…" : "Confirm & Pay"}
                {!isLoading ? <ArrowRight className="h-4 w-4" /> : null}
              </button>
              <button
                type="button"
                onClick={onEditDetails}
                className="w-full text-center text-[13px] font-semibold text-[#6B7280] transition hover:text-[#111111]"
              >
                Edit Transaction Details
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
