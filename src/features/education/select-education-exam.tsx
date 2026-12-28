"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  fetchEducationServices,
  type EducationServiceDto,
} from "@/services/education.api";
import { CN } from "@/features/dashboard-nav/dashboard-nav";
import PaymentStepBanner from "@/features/payments/payment-step-banner";

export type EducationExam = {
  id: string;
  serviceId: string;
  shortName: string;
  name: string;
  provider: string;
  /** VTUGate buyeducation product_code (e.g. nabteb_pin). */
  productCode?: string;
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

function LogoFallback({ label }: { label: string }) {
  return (
    <div
      className="flex h-full w-full items-center justify-center rounded-full text-[11px] font-bold text-white"
      style={{ background: CN.gradient }}
    >
      {label}
    </div>
  );
}

function mapService(s: EducationServiceDto): EducationExam | null {
  const serviceId = String(s.serviceId ?? s.service_id ?? "").trim();
  if (!serviceId) return null;

  const rawName =
    s.name || s.networkName || s.network_name || s.provider || `Education ${serviceId}`;
  const displayName = rawName.replace(/\b\w/g, (c) => c.toUpperCase());
  const firstWord = displayName.trim().split(/\s+/)[0] ?? "";
  const shortName = (firstWord.slice(0, 5) || "EDU").toUpperCase();
  const productCode = String(s.productCode ?? s.product_code ?? "").trim();

  return {
    id: serviceId,
    serviceId,
    shortName,
    name: displayName,
    provider: s.provider || s.networkName || s.network_name || displayName,
    productCode: productCode || undefined,
  };
}

function EducationProviderCard({
  exam,
  isSelected,
  onClick,
}: {
  exam: EducationExam;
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
      <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#F0F0F4] bg-[#FAFAFA]">
        <LogoFallback label={exam.shortName.slice(0, 3)} />
      </div>

      <div className="min-w-0 flex-1">
        <h3 className="text-[16px] font-bold tracking-[-0.01em] text-[#111111]">
          {exam.shortName}
        </h3>
        <p className="mt-0.5 truncate text-[13px] leading-5 text-[#6B7280]">
          {exam.name}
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

export default function SelectEducationExam({
  selectedExamId,
  onSelect,
}: {
  selectedExamId?: string;
  onSelect?: (exam: EducationExam) => void;
}) {
  const [query, setQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [items, setItems] = useState<EducationExam[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(query.trim()), 400);
    return () => window.clearTimeout(t);
  }, [query]);

  const loadServices = useCallback(async (search?: string) => {
    setLoading(true);
    setError(null);
    try {
      const rows = await fetchEducationServices(search);
      setItems(rows.map(mapService).filter(Boolean) as EducationExam[]);
      return true;
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Failed to load education services",
      );
      setItems([]);
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    void (async () => {
      try {
        const rows = await fetchEducationServices(
          debouncedSearch || undefined,
        );
        if (cancelled) return;
        setItems(rows.map(mapService).filter(Boolean) as EducationExam[]);
      } catch (e) {
        if (cancelled) return;
        setError(
          e instanceof Error ? e.message : "Failed to load education services",
        );
        setItems([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [debouncedSearch]);

  return (
    <div className="w-full">
      <PaymentStepBanner
        eyebrow="Education Pins"
        title="Select Education Provider"
        subtitle="Pick your exam body for a smooth and secure pin purchase experience."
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
          {Array.from({ length: 4 }).map((_, i) => (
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
            onClick={() => void loadServices(debouncedSearch || undefined)}
            className="mt-5 h-11 rounded-full px-8 text-[13px] font-semibold text-white hover:opacity-95"
            style={{ background: CN.gradient }}
          >
            Try again
          </Button>
        </div>
      )}

      {!loading && !error && items.length === 0 && (
        <div className="rounded-[20px] border border-[#ECEEF3] bg-white px-6 py-14 text-center text-[14px] text-[#6B7280] shadow-[0_8px_24px_rgba(17,17,17,0.05)]">
          {debouncedSearch
            ? "No education providers match your search."
            : "No education providers found."}
        </div>
      )}

      {!loading && !error && items.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {items.map((exam) => (
            <EducationProviderCard
              key={exam.id}
              exam={exam}
              isSelected={selectedExamId === exam.id}
              onClick={onSelect ? () => onSelect(exam) : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}
