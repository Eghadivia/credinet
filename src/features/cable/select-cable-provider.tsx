"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CN } from "@/features/dashboard-nav/dashboard-nav";
import PaymentStepBanner from "@/features/payments/payment-step-banner";
import { useCableProviders } from "@/queries/cable";
import type { CableProviderDto } from "@/services/cable.service";

export type CableProvider = {
  id: string;
  serviceId: string;
  name: string;
  shortName: string;
  description: string;
  logoSrc?: string;
};

const LOGO_BY_SLUG: Record<string, string> = {
  dstv: "/providers/dstv.png",
  gotv: "/providers/gotv.png",
  startimes: "/providers/startimes.png",
};

const DESCRIPTION_BY_SLUG: Record<string, string> = {
  dstv: "Premium multi-choice streaming services.",
  gotv: "Reliable digital terrestrial television.",
  startimes: "Affordable digital TV for every household.",
};

function titleCase(value: string) {
  return value.replace(/\b\w/g, (c) => c.toUpperCase());
}

export function mapCableProviderDto(s: CableProviderDto): CableProvider | null {
  const tvName = String(s.tv_name ?? s.network_name ?? s.name ?? "")
    .trim()
    .toLowerCase();
  const serviceId = String(s.serviceId ?? s.service_id ?? "").trim();
  if (!tvName && !serviceId) return null;

  const slug = tvName || serviceId;
  const shortName = titleCase(slug.replace(/[_-]+/g, " "));

  return {
    id: slug,
    serviceId: serviceId || slug,
    name: `${shortName} Nigeria`,
    shortName,
    description:
      DESCRIPTION_BY_SLUG[slug] ?? "Renew your cable TV subscription.",
    logoSrc: undefined,
  };
}

export function getCableProviderById(id?: string | null) {
  if (!id) return undefined;
  const slug = id.trim().toLowerCase();
  return {
    id: slug,
    serviceId: slug,
    name: `${titleCase(slug)} Nigeria`,
    shortName: titleCase(slug),
    description:
      DESCRIPTION_BY_SLUG[slug] ?? "Renew your cable TV subscription.",
    logoSrc: undefined,
  } satisfies CableProvider;
}

function LogoFallback({ label }: { label: string }) {
  return (
    <div
      className="flex h-full w-full items-center justify-center rounded-full text-[11px] font-bold text-white uppercase tracking-tight px-1 text-center select-none"
      style={{ background: CN.gradient }}
    >
      {label}
    </div>
  );
}

function ProviderCardSkeleton() {
  return (
    <div className="flex w-full items-center gap-4 rounded-[20px] border border-[#ECEEF3] bg-white px-5 py-5">
      <Skeleton className="h-12 w-12 rounded-full" />
      <div className="min-w-0 flex-1">
        <Skeleton className="mb-2 h-4 w-28" />
        <Skeleton className="h-3 w-40" />
      </div>
      <Skeleton className="h-10 w-10 rounded-full" />
    </div>
  );
}

function ProviderCard({
  provider,
  isSelected,
  onClick,
}: {
  provider: CableProvider;
  isSelected?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "group flex w-full items-center gap-4 rounded-[20px] border bg-white px-5 py-5 text-left shadow-[0_8px_24px_rgba(17,17,17,0.05)] transition hover:-translate-y-0.5 hover:border-[#F85E5E] hover:shadow-[0_14px_32px_rgba(17,17,17,0.08)]",
        isSelected
          ? "border-[#F85E5E] shadow-[0_12px_28px_rgba(248,94,94,0.12)]"
          : "border-[#ECEEF3]",
      ].join(" ")}
      aria-pressed={isSelected}
    >
      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full">
        <LogoFallback label={provider.shortName.slice(0, 5).toUpperCase()} />
      </div>

      <div className="min-w-0 flex-1">
        <h3 className="text-[16px] font-bold tracking-[-0.01em] text-[#111111]">
          {provider.shortName}
        </h3>
        <p className="mt-0.5 truncate text-[13px] leading-5 text-[#6B7280]">
          {provider.description}
        </p>
      </div>

      <span
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white shadow-[0_8px_18px_rgba(248,94,94,0.35)] transition group-hover:scale-105"
        style={{ background: CN.coral }}
        aria-hidden
      >
        <ArrowUpRight className="h-4 w-4" strokeWidth={2.25} />
      </span>
    </button>
  );
}

export default function CableProviderSelect({
  onSelect,
  selectedProviderId,
}: {
  onSelect: (provider: CableProvider) => void;
  selectedProviderId?: string | null;
}) {
  const { data, isLoading, error, refetch, isFetching } = useCableProviders();
  const [query, setQuery] = useState("");

  const items = useMemo(
    () =>
      (data ?? [])
        .map(mapCableProviderDto)
        .filter(Boolean) as CableProvider[],
    [data],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.shortName.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        item.serviceId.toLowerCase().includes(q),
    );
  }, [items, query]);

  return (
    <div className="w-full">
      <PaymentStepBanner
        eyebrow="Cable TV"
        title="Select Cable TV Service Provider"
        subtitle="Choose your network to proceed with a secure subscription renewal."
      />

      <div className="mb-5 w-full">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search for your provider"
            disabled={isLoading || Boolean(error)}
            className="h-11 rounded-[12px] border border-[#E5E7EB] bg-white pl-10 text-[13px] shadow-none focus-visible:border-[#A144F7] focus-visible:ring-0"
          />
        </div>
      </div>

      {(isLoading || isFetching) && items.length === 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <ProviderCardSkeleton key={i} />
          ))}
        </div>
      )}

      {error && !isLoading && items.length === 0 && (
        <div className="flex w-full flex-col items-center justify-center rounded-[20px] border border-[#ECEEF3] bg-white px-6 py-14 text-center shadow-[0_8px_24px_rgba(17,17,17,0.05)]">
          <p className="max-w-md text-[14px] font-medium text-[#6B7280]">
            {error instanceof Error
              ? error.message
              : "Failed to load cable providers"}
          </p>
          <Button
            type="button"
            onClick={() => void refetch()}
            className="mt-5 h-11 rounded-full px-8 text-[13px] font-semibold text-white hover:opacity-95"
            style={{ background: CN.gradient }}
          >
            Try again
          </Button>
        </div>
      )}

      {!isLoading && !error && filtered.length === 0 && (
        <div className="rounded-[20px] border border-[#ECEEF3] bg-white px-6 py-14 text-center text-[14px] text-[#6B7280] shadow-[0_8px_24px_rgba(17,17,17,0.05)]">
          No cable providers found.
        </div>
      )}

      {filtered.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {filtered.map((provider) => (
            <ProviderCard
              key={`${provider.serviceId}-${provider.id}`}
              provider={provider}
              isSelected={selectedProviderId === provider.id}
              onClick={() => onSelect(provider)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
