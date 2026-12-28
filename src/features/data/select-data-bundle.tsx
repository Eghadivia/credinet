"use client";

import { useState } from "react";
import { ArrowRight, Info } from "lucide-react";
import Image from "next/image";
import { NetworkProvider } from "@/types/airtime";
import { useDataPlans } from "@/queries/data";
import { Skeleton } from "@/components/ui/skeleton";
import { DataPlanCardSkeleton } from "./skelton-card-loading/skelton-card-loading";
import { DataPlanDto, SelectedDataPlan } from "@/types/data.type";
import { CN } from "@/features/dashboard-nav/dashboard-nav";
import PaymentStepBanner from "@/features/payments/payment-step-banner";

function extractSize(text: string) {
  const match = text.match(/(\d+(\.\d+)?\s?(GB|MB|TB))/i);
  return match ? match[0].toUpperCase() : text;
}

function extractValidity(text: string) {
  const lower = text.toLowerCase();
  if (lower.includes("daily")) return "1 Day";
  if (lower.includes("weekly")) return "7 Days";
  if (lower.includes("monthly")) return "30 Days";
  const match = text.match(/(\d+)[-\s]?(day|days|month|months)/i);
  if (match) return match[0];
  return "N/A";
}

function ProviderBar({
  provider,
  onChange,
}: {
  provider: NetworkProvider;
  onChange: () => void;
}) {
  return (
    <div className="mb-5 flex w-full items-center justify-between gap-4 rounded-[20px] border border-[#ECEEF3] bg-white px-5 py-4 shadow-[0_8px_24px_rgba(17,17,17,0.05)]">
      <div className="flex min-w-0 items-center gap-4">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#F0F0F4] bg-[#FAFAFA]">
          <Image
            src={provider.logo}
            alt={provider.name}
            width={36}
            height={36}
            className="h-9 w-9 object-contain"
          />
        </div>
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9CA3AF]">
            Network Provider
          </p>
          <p className="truncate text-[16px] font-bold tracking-[-0.01em] text-[#111111]">
            {provider.name}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onChange}
        className="shrink-0 text-[14px] font-semibold transition hover:opacity-80"
        style={{ color: CN.coral }}
      >
        Change
      </button>
    </div>
  );
}

export default function SelectDataBundle({
  selectedProvider,
  serviceId,
  dataTypeLabel,
  requiresServiceId = false,
  onChangeProvider,
  onContinue,
}: {
  selectedProvider: NetworkProvider;
  serviceId?: string;
  dataTypeLabel?: string;
  requiresServiceId?: boolean;
  onChangeProvider: () => void;
  onContinue: (selectedPlan: SelectedDataPlan) => void;
}) {
  const plansEnabled = !requiresServiceId || !!serviceId;
  const { data: plans = [], isLoading } = useDataPlans(
    selectedProvider.id,
    serviceId,
    plansEnabled,
  );
  const [selectedPlan, setSelectedPlan] = useState<DataPlanDto | null>(null);
  const formatPrice = (price: number) => `₦${price.toLocaleString()}`;

  const getPlanValue = (plan: DataPlanDto) => {
    const provider = selectedProvider.name.toLowerCase();
    if (provider.includes("mtn")) return plan.tarrifTypeId;
    if (provider.includes("airtel")) return plan.planId;
    if (provider.includes("glo")) return plan.planId;
    if (provider.includes("9mobile")) return String(plan.id);
    return null;
  };

  const subtitle = dataTypeLabel
    ? `Choose a ${dataTypeLabel} bundle to proceed with data purchase.`
    : "Choose a DG bundle to proceed with data purchase.";

  if (isLoading) {
    return (
      <div className="w-full">
        <PaymentStepBanner
          eyebrow="Data Plans"
          title="Select Data Bundle"
          subtitle={subtitle}
        />
        <div className="mb-5 flex items-center gap-4 rounded-[20px] border border-[#ECEEF3] bg-white px-5 py-4">
          <Skeleton className="h-14 w-14 rounded-full" />
          <div className="flex-1">
            <Skeleton className="mb-2 h-3 w-28" />
            <Skeleton className="h-4 w-36" />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <DataPlanCardSkeleton key={i} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      <PaymentStepBanner
        eyebrow="Data Plans"
        title="Select Data Bundle"
        subtitle={subtitle}
      />

      <ProviderBar provider={selectedProvider} onChange={onChangeProvider} />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {plans.map((plan) => {
          const isSelected = String(selectedPlan?.id) === String(plan.id);
          const name = `${selectedProvider.name} Data Plan`;
          const size = extractSize(plan.name);
          const validity = extractValidity(
            `${plan.name} ${plan.description || ""}`,
          );
          const price = Number(plan.price);

          return (
            <div
              key={plan.id}
              role="button"
              tabIndex={0}
              onClick={() => setSelectedPlan(plan)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setSelectedPlan(plan);
                }
              }}
              className={[
                "group relative flex cursor-pointer flex-col rounded-[20px] border bg-white p-5 text-left shadow-[0_8px_24px_rgba(17,17,17,0.05)] transition hover:-translate-y-0.5 hover:border-[#F85E5E] hover:shadow-[0_14px_32px_rgba(17,17,17,0.08)]",
                isSelected
                  ? "border-[#F85E5E] shadow-[0_12px_28px_rgba(248,94,94,0.12)]"
                  : "border-[#ECEEF3]",
              ].join(" ")}
            >
              {isSelected ? (
                <div
                  aria-hidden
                  className="absolute inset-x-0 top-0 h-1 rounded-t-[20px]"
                  style={{ background: CN.gradient }}
                />
              ) : null}

              <div className="flex items-start justify-between gap-3">
                <p className="text-[13px] font-semibold text-[#6B7280]">{name}</p>
                <span
                  className={[
                    "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                    isSelected ? "border-transparent" : "border-[#D1D5DB]",
                  ].join(" ")}
                  style={isSelected ? { background: CN.coral } : undefined}
                >
                  {isSelected ? (
                    <span className="h-2 w-2 rounded-full bg-white" />
                  ) : null}
                </span>
              </div>

              <p className="mt-3 text-[32px] font-bold tracking-[-0.03em] text-[#111111]">
                {size}
              </p>
              <p className="mt-1 text-[13px] text-[#6B7280]">
                Validity: {validity}
              </p>

              <div className="mt-5 flex items-center justify-between border-t border-[#F0F0F4] pt-4">
                <p className="text-[16px] font-bold text-[#111111]">
                  {formatPrice(price)}
                </p>

                {isSelected ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      const planValue = getPlanValue(plan);
                      localStorage.setItem(
                        "provider",
                        JSON.stringify({
                          providerId: selectedProvider.id,
                          providerName: selectedProvider.name,
                          planValue,
                          rawPlan: plan,
                          planSize: size,
                          amount: price,
                        }),
                      );
                      onContinue({
                        id: String(planValue),
                        name,
                        size,
                        validity,
                        price,
                      });
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[12px] font-semibold text-white"
                    style={{ background: CN.gradient }}
                  >
                    Continue <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <Info className="h-4 w-4 text-[#9CA3AF]" />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
