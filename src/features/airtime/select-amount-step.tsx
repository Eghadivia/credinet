"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import { PRESET_AMOUNTS } from "@/types/airtime";
import { ArrowRight } from "lucide-react";
import {
  MAX_PAYMENT_AMOUNT,
  formatMoneyDisplay,
  isValidPaymentAmount,
  parseMoneyInput,
  sanitizeMoneyInput,
} from "@/lib/money-input";
import { CN } from "@/features/dashboard-nav/dashboard-nav";
import PaymentStepBanner from "@/features/payments/payment-step-banner";

interface SelectAmountStepProps {
  amount: number;
  onAmountChange: (amount: number) => void;
  onProceed: () => void;
  isLoading?: boolean;
  /** For bulk airtime: number of recipients (total = amount × count). */
  recipientCount?: number;
}

export default function SelectAmountStep({
  amount,
  onAmountChange,
  onProceed,
  isLoading = false,
  recipientCount = 1,
}: SelectAmountStepProps) {
  const [amountText, setAmountText] = useState(
    amount > 0 ? String(amount) : "",
  );
  const count = Math.max(1, recipientCount);
  const totalPayable = amount * count;

  useEffect(() => {
    const current = parseMoneyInput(amountText);
    if (amount === 0 && !amountText) return;
    if (Math.abs(current - amount) > 0.001) {
      setAmountText(amount > 0 ? String(amount) : "");
    }
  }, [amount]);

  const handleCustomAmount = (e: ChangeEvent<HTMLInputElement>) => {
    const next = sanitizeMoneyInput(e.target.value, MAX_PAYMENT_AMOUNT);
    setAmountText(next);
    onAmountChange(parseMoneyInput(next));
  };

  const amountValid = isValidPaymentAmount(amount, MAX_PAYMENT_AMOUNT);

  return (
    <div className="w-full">
      <PaymentStepBanner
        eyebrow="Airtime Amount"
        title="Select Amount"
        subtitle="Please select amount for payment"
      />

      <div className="w-full rounded-[20px] border border-[#ECEEF3] bg-white p-5 shadow-[0_8px_24px_rgba(17,17,17,0.05)] sm:p-6 lg:p-8">
        <div className="mb-6 max-w-xl">
          <label className="mb-2 block text-[13px] font-semibold text-[#374151]">
            Enter Custom Amount
          </label>
          <div className="relative">
            <span
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[14px] font-semibold"
              style={{ color: CN.coral }}
            >
              ₦
            </span>
            <input
              type="text"
              inputMode="decimal"
              value={amountText}
              onChange={handleCustomAmount}
              placeholder="0.00"
              className="h-12 w-full rounded-[12px] border border-[#E5E7EB] bg-white pl-9 pr-4 text-[14px] text-[#111111] outline-none placeholder:text-[#9CA3AF] focus:border-[#A144F7]"
            />
          </div>
          <p className="mt-2 text-[12px] text-[#6B7280]">
            Max ₦{MAX_PAYMENT_AMOUNT.toLocaleString()} · up to 2 decimal places
          </p>
        </div>

        <div className="mb-8">
          <p className="mb-3 text-[12px] font-bold uppercase tracking-[0.08em] text-[#6B7280]">
            Quick Select
          </p>
          <div className="flex flex-wrap gap-3">
            {PRESET_AMOUNTS.map((preset) => {
              const active = amount === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setAmountText(String(preset));
                    onAmountChange(preset);
                  }}
                  className={[
                    "rounded-full border px-5 py-2.5 text-[13px] font-semibold transition",
                    active
                      ? "border-transparent text-white shadow-[0_8px_20px_rgba(248,94,94,0.28)]"
                      : "border-[#E5E7EB] bg-white text-[#6B7280] hover:border-[#F85E5E] hover:text-[#111111]",
                  ].join(" ")}
                  style={active ? { background: CN.gradient } : undefined}
                >
                  ₦{preset}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-[#F0F0F4] pt-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[13px] font-medium text-[#6B7280]">
              Total Payable
              {count > 1 ? (
                <span className="ml-1 text-[#9CA3AF]">
                  ({formatMoneyDisplay(amount)} × {count})
                </span>
              ) : null}
            </p>
            <p className="mt-1 text-[28px] font-bold tracking-[-0.03em] text-[#111111]">
              {formatMoneyDisplay(totalPayable)}
            </p>
          </div>
          <button
            type="button"
            onClick={onProceed}
            disabled={!amountValid || isLoading}
            className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full px-6 text-[13px] font-semibold text-white shadow-[0_12px_28px_rgba(247,72,89,0.35)] transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
            style={{ background: CN.gradient }}
          >
            {isLoading ? "Processing…" : "Proceed to Payment"}
            {!isLoading ? <ArrowRight className="h-4 w-4" /> : null}
          </button>
        </div>
      </div>
    </div>
  );
}
