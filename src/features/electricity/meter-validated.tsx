"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import { ArrowRight, Check } from "lucide-react";
import { getElectricityProviderById } from "@/features/electricity/select-electricity-provider";
import type { ValidateMeterAccountDto } from "@/services/electricity.api";
import { CN } from "@/features/dashboard-nav/dashboard-nav";
import PaymentStepBanner from "@/features/payments/payment-step-banner";

export type MeterValidationResult = {
  providerId: string;
  serviceType: string;
  customerName: string;
  meterNumber: string;
  serviceAddress: string | null;
  customerNumber?: string | null;
  balance?: number;
  validationAccountId?: number;
};

export function meterAccountToValidationResult(
  account: ValidateMeterAccountDto,
  providerId: string,
): MeterValidationResult {
  return {
    providerId,
    serviceType: account.serviceType,
    customerName: account.customerName?.trim() || account.name?.trim() || "—",
    meterNumber: (account.accountNumber ?? "").trim(),
    serviceAddress: account.serviceAddress?.trim() || null,
    customerNumber: account.customerNumber,
    balance: account.balance,
    validationAccountId: account.id,
  };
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
        "flex items-center justify-between gap-4 px-4 py-3 text-[14px]",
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

export default function MeterValidated({
  result,
  onReEnterMeter,
  onProceed,
}: {
  result: MeterValidationResult;
  onReEnterMeter: () => void;
  onProceed: () => void;
}) {
  const provider = getElectricityProviderById(result.providerId);

  return (
    <div className="w-full">
      <PaymentStepBanner
        eyebrow="Validation"
        title="Meter Validated Successfully"
        subtitle="Confirm these details, then continue to enter your payment amount."
      >
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#22C782] shadow-[0_8px_20px_rgba(34,199,130,0.35)]">
            <Check className="h-5 w-5 text-white" strokeWidth={2.5} />
          </div>
          {provider ? (
            <div className="flex items-center gap-2.5 rounded-[14px] border border-white/15 bg-white/10 px-3 py-2.5">
              <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full">
                <div
                  className="flex h-full w-full items-center justify-center text-[10px] font-bold text-white uppercase tracking-tight px-0.5 text-center select-none"
                  style={{ background: CN.gradient }}
                >
                  {provider.shortName.slice(0, 5)}
                </div>
              </div>
              <div>
                <p className="text-[10px] font-medium uppercase tracking-wider text-white/55">
                  Provider
                </p>
                <p className="text-[13px] font-bold text-white">
                  {provider.shortName}
                </p>
              </div>
            </div>
          ) : null}
        </div>
      </PaymentStepBanner>

      <div className="w-full overflow-hidden rounded-[20px] border border-[#ECEEF3] bg-white shadow-[0_8px_24px_rgba(17,17,17,0.05)]">
        <div className="grid w-full gap-0 lg:grid-cols-[minmax(0,1.4fr)_minmax(340px,0.9fr)]">
          <div className="min-w-0">
            <div className="border-b border-[#F0F0F4] px-5 py-3.5 sm:px-6">
              <p className="text-[13px] font-bold text-[#111111]">
                Customer Details
              </p>
              <p className="text-[12px] text-[#6B7280]">
                Review the validated meter information
              </p>
            </div>
            <div className="px-2 py-1 sm:px-4">
              <DetailRow label="Customer Name" value={result.customerName} />
              <DetailRow
                label="Electricity Provider"
                value={
                  provider
                    ? `${provider.shortName} · ${provider.name}`
                    : "Electricity Provider"
                }
              />
              <DetailRow label="Meter Number" value={result.meterNumber} />
              <DetailRow
                label="Service Address"
                value={result.serviceAddress ?? "—"}
                last={!result.customerNumber}
              />
              {result.customerNumber ? (
                <DetailRow
                  label="Customer Number"
                  value={result.customerNumber}
                  last
                />
              ) : null}
            </div>
          </div>

          <div className="flex min-w-0 flex-col justify-between border-t border-[#F0F0F4] bg-[#FAFAFB] p-5 sm:p-6 lg:border-l lg:border-t-0">
            <div className="mb-5">
              <p className="text-[12px] font-semibold text-[#6B7280]">
                Meter Number
              </p>
              <p className="mt-1 break-all text-[22px] font-bold tracking-[-0.02em] text-[#111111]">
                {result.meterNumber}
              </p>
              <p className="mt-2 text-[13px] leading-5 text-[#6B7280]">
                Looks correct? Continue to choose how much to recharge.
              </p>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={onProceed}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full text-[13px] font-semibold text-white shadow-[0_12px_28px_rgba(247,72,89,0.35)] transition hover:opacity-95"
                style={{ background: CN.gradient }}
              >
                Proceed to Payment Amount
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onReEnterMeter}
                className="w-full text-center text-[13px] font-medium leading-5 text-[#6B7280] transition hover:text-[#111111]"
              >
                Incorrect details? Re-enter meter number
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
