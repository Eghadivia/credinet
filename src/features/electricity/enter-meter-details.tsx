"use client";

import Image from "next/image";
import { ArrowRight, Gauge, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getElectricityProviderById } from "@/features/electricity/select-electricity-provider";
import { CN } from "@/features/dashboard-nav/dashboard-nav";
import PaymentStepBanner from "@/features/payments/payment-step-banner";

export type MeterType = "prepaid" | "postpaid";

export type EnterMeterDetailsProps = {
  providerId?: string;
  meterNumber: string;
  onMeterNumberChange: (value: string) => void;
  meterType?: MeterType;
  onMeterTypeChange: (value: MeterType) => void;
  onChangeProvider: () => void;
  onValidate: () => void | Promise<void>;
  validating?: boolean;
};

export default function EnterMeterDetails({
  providerId,
  meterNumber,
  onMeterNumberChange,
  meterType,
  onMeterTypeChange,
  onChangeProvider,
  onValidate,
  validating,
}: EnterMeterDetailsProps) {
  const provider = getElectricityProviderById(providerId);
  const canValidate = Boolean(meterNumber.trim() && meterType) && !validating;

  return (
    <div className="w-full">
      <PaymentStepBanner
        eyebrow="Meter Details"
        title="Enter Meter Details"
        subtitle="Provide your meter information to proceed"
      />

      {/* Provider bar */}
      <div className="mb-5 flex w-full items-center justify-between gap-4 rounded-[20px] border border-[#ECEEF3] bg-white px-5 py-4 shadow-[0_8px_24px_rgba(17,17,17,0.05)]">
        <div className="flex min-w-0 items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full">
            <div
              className="flex h-full w-full items-center justify-center text-[11px] font-bold text-white uppercase tracking-tight px-1 text-center select-none"
              style={{ background: CN.gradient }}
            >
              {provider?.shortName?.slice(0, 5) ?? "ELC"}
            </div>
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9CA3AF]">
              Electricity Distribution Company
            </p>
            <p className="truncate text-[16px] font-bold tracking-[-0.01em] text-[#111111]">
              {provider
                ? `${provider.shortName} · ${provider.name}`
                : "Electricity Provider"}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onChangeProvider}
          className="shrink-0 text-[14px] font-semibold transition hover:opacity-80"
          style={{ color: CN.coral }}
        >
          Change
        </button>
      </div>

      {/* Form */}
      <div className="w-full rounded-[20px] border border-[#ECEEF3] bg-white p-5 shadow-[0_8px_24px_rgba(17,17,17,0.05)] sm:p-6 lg:p-8">
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-[13px] font-semibold text-[#374151]">
              Meter Number
            </label>
            <div className="relative">
              <span
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2"
                style={{ color: CN.coral }}
              >
                <Gauge className="h-4 w-4" strokeWidth={1.75} />
              </span>
              <Input
                value={meterNumber}
                onChange={(e) => onMeterNumberChange(e.target.value)}
                placeholder="Enter meter number"
                className="h-12 rounded-[12px] border border-[#E5E7EB] bg-white pl-10 text-[14px] shadow-none focus-visible:border-[#A144F7] focus-visible:ring-0"
                inputMode="numeric"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-[13px] font-semibold text-[#374151]">
              Meter Type
            </label>
            <Select
              value={meterType}
              onValueChange={(v) => onMeterTypeChange(v as MeterType)}
            >
              <SelectTrigger className="h-12 w-full rounded-[12px] border border-[#E5E7EB] bg-white text-[14px] shadow-none focus:ring-0 focus:border-[#A144F7]">
                <SelectValue placeholder="Select meter type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="prepaid">Prepaid</SelectItem>
                <SelectItem value="postpaid">Postpaid</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <button
          type="button"
          onClick={onValidate}
          disabled={!canValidate}
          className="mt-6 inline-flex h-11 items-center gap-2 rounded-full px-6 text-[13px] font-semibold text-white shadow-[0_12px_28px_rgba(247,72,89,0.35)] transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
          style={{ background: CN.gradient }}
        >
          {validating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              Validating…
            </>
          ) : (
            <>
              Validate Meter
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
