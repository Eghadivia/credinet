"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { ArrowRight, Loader2, Lock } from "lucide-react";
import { getElectricityProviderById } from "@/features/electricity/select-electricity-provider";
import type { MeterValidationResult } from "@/features/electricity/meter-validated";
import {
  MAX_PAYMENT_AMOUNT,
  formatMoneyDisplay,
  isValidPaymentAmount,
  parseMoneyInput,
  sanitizeMoneyInput,
} from "@/lib/money-input";
import { CN } from "@/features/dashboard-nav/dashboard-nav";
import PaymentStepBanner from "@/features/payments/payment-step-banner";

export default function EnterPaymentAmount({
  result,
  amount,
  onAmountChange,
  onContinue,
  paying,
}: {
  result: MeterValidationResult;
  amount: number | null;
  onAmountChange: (amount: number | null) => void;
  onContinue: () => void;
  paying?: boolean;
}) {
  const provider = getElectricityProviderById(result.providerId);
  const fee = 0;
  const [amountText, setAmountText] = useState(
    amount && amount > 0 ? String(amount) : "",
  );

  useEffect(() => {
    const current = parseMoneyInput(amountText);
    if ((amount === null || amount === 0) && !amountText) return;
    if (amount !== null && Math.abs(current - amount) > 0.001) {
      setAmountText(amount > 0 ? String(amount) : "");
    }
  }, [amount]);

  const total = useMemo(() => {
    if (!amount) return null;
    return amount + fee;
  }, [amount]);

  const MIN_ELECTRICITY_AMOUNT = 1000;
  const quickAmounts = [1000, 5000, 10000, 20000];
  const amountBelowMin = amount !== null && amount > 0 && amount < MIN_ELECTRICITY_AMOUNT;
  const amountValid = amount !== null && isValidPaymentAmount(amount) && amount >= MIN_ELECTRICITY_AMOUNT;

  const handleContinue = () => {
    if (provider) {
      localStorage.setItem(
        "provider",
        JSON.stringify({
          providerId: provider.id,
          providerName: provider.name,
          providerShortName: provider.shortName,
        }),
      );
    }
    onContinue();
  };

  return (
    <div className="w-full">
      <PaymentStepBanner
        eyebrow="Payment Amount"
        title="Enter Payment Amount"
        subtitle="Specify how much you would like to recharge your meter with."
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(300px,0.8fr)]">
        {/* Amount form */}
        <div className="rounded-[20px] border border-[#ECEEF3] bg-white p-5 shadow-[0_8px_24px_rgba(17,17,17,0.05)] sm:p-6">
          <div>
            <label className="mb-2 block text-[13px] font-semibold text-[#374151]">
              Amount to Recharge
            </label>
            <div className="relative">
              <span
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[14px] font-semibold"
                style={{ color: CN.coral }}
              >
                ₦
              </span>
              <input
                value={amountText}
                onChange={(e) => {
                  const next = sanitizeMoneyInput(e.target.value);
                  setAmountText(next);
                  const parsed = parseMoneyInput(next);
                  onAmountChange(parsed > 0 ? parsed : null);
                }}
                placeholder="0.00"
                className={`h-12 w-full rounded-[12px] border bg-white pl-9 pr-4 text-[14px] text-[#111111] outline-none placeholder:text-[#9CA3AF] ${
                  amountBelowMin
                    ? "border-red-500 focus:border-red-500"
                    : "border-[#E5E7EB] focus:border-[#A144F7]"
                }`}
                inputMode="decimal"
              />
            </div>
            {amountBelowMin ? (
              <p className="mt-2 text-[12px] font-semibold text-red-600">
                Minimum ₦1,000 required for electricity recharge
              </p>
            ) : (
              <p className="mt-2 text-[12px] text-[#6B7280]">
                Min ₦1,000 · Max ₦{MAX_PAYMENT_AMOUNT.toLocaleString()} · up to 2 decimal places
              </p>
            )}
          </div>

          <div className="mt-6">
            <p className="mb-3 text-[12px] font-bold uppercase tracking-[0.08em] text-[#6B7280]">
              Quick Select
            </p>
            <div className="flex flex-wrap gap-2.5">
              {quickAmounts.map((v) => {
                const active = amount === v;
                return (
                  <button
                    key={v}
                    type="button"
                    onClick={() => {
                      setAmountText(String(v));
                      onAmountChange(v);
                    }}
                    className={[
                      "rounded-full border px-4 py-2 text-[13px] font-semibold transition",
                      active
                        ? "border-transparent text-white shadow-[0_8px_20px_rgba(248,94,94,0.28)]"
                        : "border-[#E5E7EB] bg-white text-[#6B7280] hover:border-[#F85E5E] hover:text-[#111111]",
                    ].join(" ")}
                    style={active ? { background: CN.gradient } : undefined}
                  >
                    ₦{v.toLocaleString()}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  setAmountText("");
                  onAmountChange(null);
                }}
                className="rounded-full border border-[#E5E7EB] bg-white px-4 py-2 text-[13px] font-semibold text-[#6B7280] transition hover:border-[#F85E5E] hover:text-[#111111]"
              >
                Custom
              </button>
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="flex flex-col gap-4">
          <div className="overflow-hidden rounded-[20px] border border-[#ECEEF3] bg-white shadow-[0_8px_24px_rgba(17,17,17,0.05)]">
            <div className="flex items-center gap-3 border-b border-[#F0F0F4] px-5 py-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full">
                <div
                  className="flex h-full w-full items-center justify-center text-[10px] font-bold text-white uppercase tracking-tight px-1 text-center select-none"
                  style={{ background: CN.gradient }}
                >
                  {provider?.shortName?.slice(0, 5) ?? "ELC"}
                </div>
              </div>
              <div className="min-w-0">
                <p className="truncate text-[14px] font-bold text-[#111111]">
                  {provider?.shortName ?? "Electricity"}
                </p>
                <p className="truncate text-[12px] text-[#6B7280]">
                  {provider?.name ?? "Distribution Company"}
                </p>
              </div>
            </div>

            <div className="space-y-3 px-5 py-4 text-[13px]">
              <div className="flex justify-between gap-3">
                <span className="text-[#9CA3AF]">Customer</span>
                <span className="text-right font-semibold text-[#111111]">
                  {result.customerName}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#9CA3AF]">Meter</span>
                <span className="text-right font-semibold text-[#111111]">
                  {result.meterNumber}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#9CA3AF]">Address</span>
                <span className="text-right font-semibold text-[#111111]">
                  {result.serviceAddress ?? "—"}
                </span>
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-[20px] border border-[#ECEEF3] bg-white shadow-[0_8px_24px_rgba(17,17,17,0.05)]">
            <div
              className="px-5 py-5 text-white"
              style={{ background: CN.gradient }}
            >
              <p className="text-[12px] font-semibold text-white/85">
                Total Payment
              </p>
              <p className="mt-1 text-[30px] font-bold tracking-[-0.03em]">
                {total ? formatMoneyDisplay(total) : "₦0.00"}
              </p>
              <p className="mt-1 text-[12px] text-white/75">
                Includes ₦{fee.toLocaleString()}.00 service fee
              </p>
            </div>

            <div className="p-5">
              <button
                type="button"
                onClick={handleContinue}
                disabled={!amountValid || paying}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full text-[13px] font-semibold text-white shadow-[0_12px_28px_rgba(247,72,89,0.35)] transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
                style={{ background: CN.gradient }}
              >
                {paying ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                    Redirecting…
                  </>
                ) : (
                  <>
                    Continue to Payment
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
              <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-[#9CA3AF]">
                <Lock className="h-3.5 w-3.5" />
                Payment secured by 256-bit SSL
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
