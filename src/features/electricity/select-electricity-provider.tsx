"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  fetchElectricityBillers,
  type ElectricityBillerDto,
} from "@/services/electricity.api";
import { Skeleton } from "@/components/ui/skeleton";
import { CN } from "@/features/dashboard-nav/dashboard-nav";
import PaymentStepBanner from "@/features/payments/payment-step-banner";

export type ElectricityProvider = {
  id: string;
  shortName: string;
  name: string;
  logoSrc?: string;
  billerId: number;
  productId: number;
  serviceType: string;
};

function ProviderCardSkeleton() {
  return (
    <div className="flex w-full items-center gap-4 rounded-[20px] border border-[#ECEEF3] bg-white px-5 py-5">
      <Skeleton className="h-14 w-14 rounded-full" />
      <div className="min-w-0 flex-1">
        <Skeleton className="mb-2 h-4 w-28" />
        <Skeleton className="h-3 w-40" />
      </div>
      <Skeleton className="h-10 w-10 rounded-full" />
    </div>
  );
}

/** Full catalog cache for getElectricityProviderById on later wizard steps. */
let electricityProvidersCache: ElectricityProvider[] = [];

export function setElectricityProvidersCache(providers: ElectricityProvider[]) {
  electricityProvidersCache = providers;
}



function mapBillerToProvider(b: ElectricityBillerDto): ElectricityProvider {
  const firstWord = b.name.trim().split(/\s+/)[0] ?? "";
  const shortName = (
    firstWord.slice(0, 5) ||
    b.serviceType.split("_")[0] ||
    "ELC"
  ).toUpperCase();

  return {
    id: String(b.billerId),
    shortName,
    name: b.name.replace(/\b\w/g, (c) => c.toUpperCase()),
    logoSrc: undefined,
    billerId: b.billerId,
    productId: b.productId,
    serviceType: b.serviceType,
  };
}

export function getElectricityProviderById(id?: string) {
  if (!id) return undefined;
  return electricityProvidersCache.find((p) => p.id === id);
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

export function ProviderCard({
  provider,
  isSelected,
  onClick,
}: {
  provider: ElectricityProvider;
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
        <LogoFallback label={provider.shortName.slice(0, 5)} />
      </div>

      <div className="min-w-0 flex-1">
        <h3 className="text-[16px] font-bold tracking-[-0.01em] text-[#111111]">
          {provider.shortName}
        </h3>
        <p className="mt-0.5 truncate text-[13px] leading-5 text-[#6B7280]">
          {provider.name}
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

export default function SelectElectricityProvider({
  selectedProviderId,
  onSelect,
}: {
  selectedProviderId?: string;
  onSelect?: (provider: ElectricityProvider) => void;
}) {
  const [query, setQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [providers, setProviders] = useState<ElectricityProvider[]>(() => [
    ...electricityProvidersCache,
  ]);
  const [loading, setLoading] = useState(
    () => electricityProvidersCache.length === 0,
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(query.trim()), 400);
    return () => window.clearTimeout(t);
  }, [query]);

  const applyBillers = useCallback((mapped: ElectricityProvider[], search?: string) => {
    setProviders(mapped);
    // Keep full catalog in cache for later wizard steps (lookup by id).
    if (!search?.trim()) {
      setElectricityProvidersCache(mapped);
    } else {
      // Merge searched hits so a selected provider remains resolvable.
      const byId = new Map(
        electricityProvidersCache.map((p) => [p.id, p] as const),
      );
      for (const p of mapped) byId.set(p.id, p);
      setElectricityProvidersCache([...byId.values()]);
    }
  }, []);

  const loadBillers = useCallback(
    async (search?: string) => {
      setLoading(true);
      setError(null);
      try {
        const billers = await fetchElectricityBillers(search);
        applyBillers(
          billers.map(mapBillerToProvider),
          search,
        );
      } catch (e) {
        const message =
          e instanceof Error ? e.message : "Failed to load providers";
        setError(message);
        setProviders([]);
      } finally {
        setLoading(false);
      }
    },
    [applyBillers],
  );

  useEffect(() => {
    // Serve cached full list instantly on first paint when not searching.
    if (!debouncedSearch && electricityProvidersCache.length > 0) {
      setProviders([...electricityProvidersCache]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    void (async () => {
      try {
        const billers = await fetchElectricityBillers(
          debouncedSearch || undefined,
        );
        if (cancelled) return;
        applyBillers(
          billers.map(mapBillerToProvider),
          debouncedSearch || undefined,
        );
      } catch (e) {
        if (cancelled) return;
        const message =
          e instanceof Error ? e.message : "Failed to load providers";
        setError(message);
        setProviders([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [debouncedSearch, applyBillers]);

  return (
    <div className="w-full">
      <PaymentStepBanner
        eyebrow="Electricity Bills"
        title="Select Electricity Provider"
        subtitle="Pick your electricity provider for a smooth and secure payment experience."
      />

      <div className="mb-5 w-full">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search for your provider"
            className="h-11 rounded-[12px] border border-[#E5E7EB] bg-white pl-10 text-[13px] shadow-none focus-visible:border-[#A144F7] focus-visible:ring-0"
          />
        </div>
      </div>

      {loading && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <ProviderCardSkeleton key={i} />
          ))}
        </div>
      )}

      {error && !loading && (
        <div className="flex w-full flex-col items-center justify-center rounded-[20px] border border-[#ECEEF3] bg-white px-6 py-14 text-center shadow-[0_8px_24px_rgba(17,17,17,0.05)]">
          <p className="max-w-md text-[14px] font-medium text-[#6B7280]">
            {error}
          </p>
          <Button
            type="button"
            onClick={() => void loadBillers(debouncedSearch || undefined)}
            className="mt-5 h-11 rounded-full px-8 text-[13px] font-semibold text-white hover:opacity-95"
            style={{ background: CN.gradient }}
          >
            Try again
          </Button>
        </div>
      )}

      {!loading && !error && providers.length === 0 && (
        <div className="rounded-[20px] border border-[#ECEEF3] bg-white px-6 py-14 text-center text-[14px] text-[#6B7280] shadow-[0_8px_24px_rgba(17,17,17,0.05)]">
          {debouncedSearch
            ? "No providers match your search."
            : "No electricity providers found."}
        </div>
      )}

      {!loading && !error && providers.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {providers.map((p) => (
            <ProviderCard
              key={p.id}
              provider={p}
              isSelected={selectedProviderId === p.id}
              onClick={onSelect ? () => onSelect(p) : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}
