"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Hash, Loader2, Phone } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  fetchEducationPrice,
  type EducationPriceDto,
} from "@/services/education.api";
import type { EducationExam } from "./select-education-exam";
import { CN } from "@/features/dashboard-nav/dashboard-nav";
import PaymentStepBanner from "@/features/payments/payment-step-banner";

export type EducationPurchaseDraft = {
  exam: EducationExam;
  price: EducationPriceDto;
  productCode: string;
  unitPrice: number;
  phone: string;
  quantity: number;
  amount: number;
};

export default function EducationPurchaseForm({
  exam,
  loading,
  onBack,
  onSubmit,
}: {
  exam: EducationExam;
  loading?: boolean;
  onBack: () => void;
  onSubmit: (draft: EducationPurchaseDraft) => void;
}) {
  const [priceLoading, setPriceLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [price, setPrice] = useState<EducationPriceDto | null>(null);
  const [phone, setPhone] = useState("");
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setPriceLoading(true);
      setError(null);
      try {
        const row = await fetchEducationPrice(exam.serviceId);
        if (cancelled) return;
        setPrice(row);
      } catch (e) {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : "Failed to load price");
      } finally {
        if (!cancelled) setPriceLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [exam.serviceId]);

  const productCode =
    exam.productCode ||
    price?.productCode ||
    price?.product_code ||
    price?.type ||
    exam.name.toLowerCase().replace(/\s+/g, "");
  const unitPrice = Number(price?.price ?? 0);
  const amount = Math.round(unitPrice * Math.max(1, quantity) * 100) / 100;

  const canSubmit = useMemo(() => {
    return (
      !priceLoading &&
      !error &&
      Boolean(productCode) &&
      unitPrice > 0 &&
      phone.trim().length >= 10 &&
      quantity >= 1 &&
      !loading
    );
  }, [priceLoading, error, productCode, unitPrice, phone, quantity, loading]);

  const formatNaira = (value: number) => {
    const num = Number(value) || 0;
    const formatted = new Intl.NumberFormat("en-NG", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
    return `₦${formatted}`;
  };

  return (
    <div className="w-full">
      <PaymentStepBanner
        eyebrow="Education Pins"
        title="Buy Education Pins"
        subtitle="Confirm price, enter phone and quantity, then pay."
      />

      <div className="mb-5 flex w-full items-center justify-between gap-4 rounded-[20px] border border-[#ECEEF3] bg-white px-5 py-4 shadow-[0_8px_24px_rgba(17,17,17,0.05)]">
        <div className="flex min-w-0 items-center gap-4">
          <div
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
            style={{ background: CN.gradient }}
          >
            {exam.shortName.slice(0, 3)}
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9CA3AF]">
              Selected Provider
            </p>
            <p className="truncate text-[16px] font-bold tracking-[-0.01em] text-[#111111]">
              {exam.shortName} · {exam.name}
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

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(280px,0.8fr)]">
        <div className="w-full rounded-[20px] border border-[#ECEEF3] bg-white p-5 shadow-[0_8px_24px_rgba(17,17,17,0.05)] sm:p-6 lg:p-8">
          <div className="mb-5 rounded-[16px] border border-[#ECEEF3] bg-[#FAFAFA] px-4 py-4">
            {priceLoading ? (
              <p className="text-[14px] text-[#6B7280]">Fetching pin price…</p>
            ) : error ? (
              <p className="text-[14px] font-medium text-red-500">{error}</p>
            ) : (
              <>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9CA3AF]">
                  Unit Price
                </p>
                <p className="mt-1 text-[28px] font-bold tracking-[-0.03em] text-[#111111]">
                  {formatNaira(unitPrice)}
                </p>
                <p className="mt-1 text-[13px] text-[#6B7280]">
                  Product: {productCode || "—"}
                </p>
              </>
            )}
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-[13px] font-semibold text-[#374151]">
                Phone number
              </label>
              <div className="relative">
                <span
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2"
                  style={{ color: CN.coral }}
                >
                  <Phone className="h-4 w-4" strokeWidth={1.75} />
                </span>
                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Enter phone number"
                  className="h-12 rounded-[12px] border border-[#E5E7EB] bg-white pl-10 text-[14px] shadow-none focus-visible:border-[#A144F7] focus-visible:ring-0"
                  inputMode="tel"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-[13px] font-semibold text-[#374151]">
                Quantity
              </label>
              <div className="relative">
                <span
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2"
                  style={{ color: CN.coral }}
                >
                  <Hash className="h-4 w-4" strokeWidth={1.75} />
                </span>
                <Input
                  type="number"
                  min={1}
                  value={quantity}
                  onChange={(e) =>
                    setQuantity(Math.max(1, Number(e.target.value) || 1))
                  }
                  className="h-12 rounded-[12px] border border-[#E5E7EB] bg-white pl-10 text-[14px] shadow-none focus-visible:border-[#A144F7] focus-visible:ring-0"
                />
              </div>
            </div>
          </div>
        </div>

        <div
          className="flex flex-col justify-between rounded-[20px] p-5 text-white shadow-[0_12px_32px_rgba(168,85,247,0.25)] sm:p-6"
          style={{ background: CN.gradient }}
        >
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/70">
              Total Payment
            </p>
            <p className="mt-2 text-[28px] font-bold tracking-[-0.03em]">
              {formatNaira(amount)}
            </p>
            <p className="mt-2 text-[13px] text-white/75">
              {quantity} × {formatNaira(unitPrice)} · ₦0.00 service fee
            </p>
          </div>

          <button
            type="button"
            disabled={!canSubmit}
            onClick={() => {
              if (!price || !canSubmit) return;
              onSubmit({
                exam,
                price,
                productCode,
                unitPrice,
                phone: phone.trim(),
                quantity,
                amount,
              });
            }}
            className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white px-6 text-[13px] font-semibold text-[#111111] transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                Processing…
              </>
            ) : (
              <>
                Pay now
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
