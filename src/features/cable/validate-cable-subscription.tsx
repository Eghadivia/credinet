"use client";

import { useState } from "react";
import { ArrowRight, CreditCard, Info, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useValidateCable } from "@/queries/cable";
import { toast } from "sonner";
import { CN } from "@/features/dashboard-nav/dashboard-nav";
import type { CableProvider } from "@/features/cable/select-cable-provider";
import PaymentStepBanner from "@/features/payments/payment-step-banner";

export default function CableTVValidate({
  provider,
  onBack,
  onContinue,
}: {
  provider: CableProvider;
  onBack: () => void;
  onContinue: (data: any) => void;
}) {
  const [smartCard, setSmartCard] = useState("");
  const validateCableMutation = useValidateCable();

  const handleValidate = async () => {
    if (!smartCard.trim()) {
      toast.error("Please enter smartcard number");
      return;
    }

    try {
      const res = await validateCableMutation.mutateAsync({
        provider: provider.id,
        smartcardNumber: smartCard.trim(),
        serviceId: provider.serviceId,
      });

      const status = String(res.status);
      const isSuccess =
        status === "200" || status === "2000" || status === "0";

      if (isSuccess) {
        toast.success(res.description || "Cable validated successfully");
        const customer = res.data?.[0];

        onContinue({
          smartCard: smartCard.trim(),
          customerName: customer?.customerName || customer?.name,
          customerNumber: customer?.customerNumber,
          currentBouquet: customer?.currentBouquet,
          plans: res.plans,
        });
        return;
      }

      if (status === "400" || status === "400") {
        toast.error("Check your provided details. This is incorrect.");
        return;
      }

      toast.error(res.description || "Validation failed");
    } catch (error: any) {
      const payload = error?.response?.data as
        | {
            status?: string | number;
            description?: string;
            data?: any[];
            plans?: any[];
          }
        | undefined;
      const status = payload?.status != null ? String(payload.status) : "";
      if (
        payload &&
        (status === "200" || status === "2000" || status === "0")
      ) {
        toast.success(payload.description || "Cable validated successfully");
        const customer = payload.data?.[0];
        onContinue({
          smartCard: smartCard.trim(),
          customerName: customer?.customerName || customer?.name,
          customerNumber: customer?.customerNumber,
          currentBouquet: customer?.currentBouquet,
          plans: payload.plans,
        });
        return;
      }

      toast.error(payload?.description || "Cable validation failed");
    }
  };

  const canValidate =
    Boolean(smartCard.trim()) && !validateCableMutation.isPending;

  return (
    <div className="w-full">
      <PaymentStepBanner
        eyebrow="Decoder Details"
        title="Smartcard / Decoder Number"
        subtitle="Enter your smartcard number to validate your subscription"
      />

      <div className="mb-5 flex w-full items-center justify-between gap-4 rounded-[20px] border border-[#ECEEF3] bg-white px-5 py-4 shadow-[0_8px_24px_rgba(17,17,17,0.05)]">
        <div className="flex min-w-0 items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full">
            <div
              className="flex h-full w-full items-center justify-center text-[11px] font-bold text-white uppercase tracking-tight px-1 text-center select-none"
              style={{ background: CN.gradient }}
            >
              {provider.shortName.slice(0, 5).toUpperCase()}
            </div>
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9CA3AF]">
              Current Provider
            </p>
            <p className="truncate text-[16px] font-bold tracking-[-0.01em] text-[#111111]">
              {provider.shortName} · Cable Television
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

      <div className="mb-5 flex w-full items-start gap-3 rounded-[20px] border border-[#ECEEF3] bg-white px-5 py-4 shadow-[0_8px_24px_rgba(17,17,17,0.05)]">
        <span
          className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
          style={{ background: `${CN.coral}18`, color: CN.coral }}
        >
          <Info className="h-4 w-4" strokeWidth={2} />
        </span>
        <div>
          <p className="text-[14px] font-bold text-[#111111]">Finding your ID</p>
          <p className="mt-1 text-[13px] leading-5 text-[#6B7280]">
            Your Smartcard or Decoder number is usually on a sticker underneath
            your decoder or on the card itself.
          </p>
        </div>
      </div>

      <div className="w-full rounded-[20px] border border-[#ECEEF3] bg-white p-5 shadow-[0_8px_24px_rgba(17,17,17,0.05)] sm:p-6 lg:p-8">
        <label className="mb-2 block text-[13px] font-semibold text-[#374151]">
          Smartcard / Decoder Number
        </label>
        <div className="relative">
          <span
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2"
            style={{ color: CN.coral }}
          >
            <CreditCard className="h-4 w-4" strokeWidth={1.75} />
          </span>
          <Input
            value={smartCard}
            onChange={(e) => setSmartCard(e.target.value)}
            placeholder="e.g. 1234567890"
            className="h-12 rounded-[12px] border border-[#E5E7EB] bg-white pl-10 text-[14px] shadow-none focus-visible:border-[#A144F7] focus-visible:ring-0"
            inputMode="numeric"
          />
        </div>
        <p className="mt-2 text-[13px] text-[#6B7280]">
          Ensure the decoder is powered on during validation.
        </p>

        <button
          type="button"
          onClick={handleValidate}
          disabled={!canValidate}
          className="mt-6 inline-flex h-11 items-center gap-2 rounded-full px-6 text-[13px] font-semibold text-white shadow-[0_12px_28px_rgba(247,72,89,0.35)] transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
          style={{ background: CN.gradient }}
        >
          {validateCableMutation.isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              Validating…
            </>
          ) : (
            <>
              Validate Subscription
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>

        <div className="mt-8 flex flex-wrap items-center gap-5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#9CA3AF]">
          <span>Secure Transaction</span>
          <span>PCI-DSS Compliant</span>
        </div>
      </div>
    </div>
  );
}
