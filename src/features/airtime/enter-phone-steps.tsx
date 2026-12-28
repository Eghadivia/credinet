"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { ArrowRight, Phone, Signal, Upload, X } from "lucide-react";
import { NetworkProvider } from "@/types/airtime";
import Image from "next/image";
import { HugeiconsIcon } from "@hugeicons/react";
import { User03Icon, UserMultiple02Icon } from "@hugeicons/core-free-icons";
import { toast } from "sonner";
import { useCurrentUser } from "@/queries/auth";
import { CN } from "@/features/dashboard-nav/dashboard-nav";
import PaymentStepBanner from "@/features/payments/payment-step-banner";

type RecipientType = "self" | "others" | "bulk";

const MAX_BULK_PHONES = 50;
const MAX_UPLOAD_BYTES = 200 * 1024;

// Full Nigerian number: 11 digits starting with 0 (e.g. 08012345678),
// or the international form 234XXXXXXXXXX.
function isFullNgPhone(raw: string) {
  const digits = raw.replace(/\D/g, "");
  return /^0[789]\d{9}$/.test(digits) || /^234[789]\d{9}$/.test(digits);
}

function extractPhonesFromFileText(raw: string): string[] {
  return raw
    .split(/[\s,;|]+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

interface EnterPhoneStepProps {
  selectedProvider: NetworkProvider;
  onChangeProvider: () => void;
  phoneNumber: string;
  onPhoneChange: (phone: string) => void;
  recipientType: RecipientType;
  onRecipientTypeChange: (type: RecipientType) => void;
  bulkPhonesText?: string;
  onBulkPhonesChange?: (value: string) => void;
  bulkPhoneCount?: number;
  /** Bulk is airtime-only; keep false for data/cable reuse. */
  enableBulk?: boolean;
  onContinue: () => void;
  isLoading?: boolean;
}

export default function EnterPhoneStep({
  selectedProvider,
  onChangeProvider,
  phoneNumber,
  onPhoneChange,
  recipientType,
  onRecipientTypeChange,
  bulkPhonesText = "",
  onBulkPhonesChange,
  bulkPhoneCount = 0,
  enableBulk = false,
  onContinue,
  isLoading = false,
}: EnterPhoneStepProps) {
  const { data: user } = useCurrentUser();
  const userPhone = user?.phone || "";
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadName, setUploadName] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (recipientType === "self" && userPhone) {
      const clean = userPhone.replace("+234", "").trim();
      onPhoneChange(clean);
    }

    if (
      recipientType === "others" ||
      (!enableBulk && recipientType === "bulk")
    ) {
      if (recipientType === "others") onPhoneChange("");
      if (!enableBulk && recipientType === "bulk") {
        onRecipientTypeChange("others");
      }
    }

    if (recipientType !== "bulk") {
      setUploadName(null);
    }
  }, [recipientType, userPhone, enableBulk]);

  const canContinue =
    recipientType === "self"
      ? Boolean(userPhone)
      : recipientType === "bulk"
        ? enableBulk && bulkPhoneCount >= 1
        : isFullNgPhone(phoneNumber);

  const phoneDigits = phoneNumber.replace(/\D/g, "");
  const showPhoneError =
    recipientType === "others" &&
    phoneDigits.length > 0 &&
    !isFullNgPhone(phoneNumber);

  const tabClass = (active: boolean) =>
    [
      "inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-[13px] font-semibold transition sm:px-5 sm:text-[14px]",
      active
        ? "text-white shadow-[0_8px_20px_rgba(248,94,94,0.30)]"
        : "bg-transparent text-[#6B7280] hover:text-[#374151]",
    ].join(" ");

  const clearUploadedFile = () => {
    setUploadName(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleBulkFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const lower = file.name.toLowerCase();
    const allowed =
      lower.endsWith(".csv") ||
      lower.endsWith(".txt") ||
      file.type === "text/csv" ||
      file.type === "text/plain" ||
      file.type === "application/vnd.ms-excel";

    if (!allowed) {
      toast.error("Upload a .csv or .txt file");
      e.target.value = "";
      return;
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      toast.error("File is too large (max 200KB)");
      e.target.value = "";
      return;
    }

    setUploading(true);
    try {
      const text = await file.text();
      const parts = extractPhonesFromFileText(text);
      if (!parts.length) {
        toast.error("No phone numbers found in that file");
        e.target.value = "";
        return;
      }

      const merged = [bulkPhonesText.trim(), parts.join("\n")]
        .filter(Boolean)
        .join("\n");
      onBulkPhonesChange?.(merged);
      setUploadName(file.name);

      const previewCount = Math.min(parts.length, MAX_BULK_PHONES);
      toast.success(
        `Loaded ${previewCount} number${previewCount === 1 ? "" : "s"} from ${file.name}`,
      );
    } catch {
      toast.error("Could not read that file");
      e.target.value = "";
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="w-full">
      <PaymentStepBanner
        eyebrow="Airtime Recharge"
        title={
          recipientType === "bulk"
            ? "Enter Phone Numbers"
            : "Enter Phone Number"
        }
        subtitle={
          recipientType === "bulk"
            ? "Paste numbers or upload a .csv / .txt file (max 50). Same airtime amount applies to each."
            : "Provide the recipient's mobile number for the airtime recharge."
        }
      />

      <div className="mb-5 flex w-full items-center justify-between gap-4 rounded-[20px] border border-[#ECEEF3] bg-white px-5 py-4 shadow-[0_8px_24px_rgba(17,17,17,0.05)]">
        <div className="flex min-w-0 items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#F0F0F4] bg-[#FAFAFA]">
            <Image
              src={selectedProvider.logo}
              alt={selectedProvider.name}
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
              {selectedProvider.name}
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

      <div className="w-full rounded-[20px] border border-[#ECEEF3] bg-white p-5 shadow-[0_8px_24px_rgba(17,17,17,0.05)] sm:p-6 lg:p-8">
        <div className="mb-6 inline-flex w-fit max-w-full flex-wrap items-center rounded-full border border-[#E5E7EB] bg-white p-1">
          <button
            type="button"
            onClick={() => onRecipientTypeChange("self")}
            className={tabClass(recipientType === "self")}
            style={
              recipientType === "self" ? { background: CN.gradient } : undefined
            }
          >
            <HugeiconsIcon
              icon={User03Icon}
              className="h-4 w-4"
              color="currentColor"
            />
            <span>Self-Recharge</span>
          </button>
          <button
            type="button"
            onClick={() => onRecipientTypeChange("others")}
            className={tabClass(recipientType === "others")}
            style={
              recipientType === "others"
                ? { background: CN.gradient }
                : undefined
            }
          >
            <HugeiconsIcon
              icon={UserMultiple02Icon}
              className="h-4 w-4"
              color="currentColor"
            />
            <span>Send to Others</span>
          </button>
          {enableBulk ? (
            <button
              type="button"
              onClick={() => onRecipientTypeChange("bulk")}
              className={tabClass(recipientType === "bulk")}
              style={
                recipientType === "bulk"
                  ? { background: CN.gradient }
                  : undefined
              }
            >
              <HugeiconsIcon
                icon={UserMultiple02Icon}
                className="h-4 w-4"
                color="currentColor"
              />
              <span>Bulk</span>
            </button>
          ) : null}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div>
            {enableBulk && recipientType === "bulk" ? (
              <>
                <label className="mb-2 block text-[13px] font-semibold text-[#374151]">
                  Phone Numbers (max {MAX_BULK_PHONES})
                </label>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.txt,text/csv,text/plain"
                  className="hidden"
                  onChange={handleBulkFile}
                />

                <button
                  type="button"
                  disabled={uploading || isLoading}
                  onClick={() => fileInputRef.current?.click()}
                  className="mb-3 flex w-full items-center justify-center gap-2 rounded-[12px] border border-dashed border-[#D1D5DB] bg-[#FAFAFA] px-4 py-4 text-[13px] font-semibold text-[#374151] transition hover:border-[#F85E5E] hover:bg-[#FFF8F8] disabled:opacity-50"
                >
                  <Upload className="h-4 w-4" style={{ color: CN.coral }} />
                  {uploading ? "Reading file…" : "Upload .csv or .txt file"}
                </button>

                {uploadName ? (
                  <div className="mb-3 flex items-center justify-between gap-2 rounded-[10px] border border-[#E5E7EB] bg-white px-3 py-2 text-[12px] text-[#374151]">
                    <span className="truncate font-medium">{uploadName}</span>
                    <button
                      type="button"
                      onClick={clearUploadedFile}
                      className="inline-flex shrink-0 items-center gap-1 text-[#6B7280] hover:text-[#111111]"
                      aria-label="Clear uploaded file"
                    >
                      <X className="h-3.5 w-3.5" />
                      Clear
                    </button>
                  </div>
                ) : null}

                <textarea
                  value={bulkPhonesText}
                  onChange={(e) => onBulkPhonesChange?.(e.target.value)}
                  rows={6}
                  placeholder={"08012345678\n08023456789\n08034567890"}
                  className="w-full rounded-[12px] border border-[#E5E7EB] bg-white px-4 py-3 text-[14px] text-[#111111] outline-none placeholder:text-[#9CA3AF] focus:border-[#A144F7]"
                />
                <p className="mt-2.5 text-[12px] text-[#6B7280]">
                  Paste numbers or upload a file (one per line, or
                  comma-separated).{" "}
                  <span className="font-semibold text-[#111111]">
                    {bulkPhoneCount}
                  </span>{" "}
                  valid number{bulkPhoneCount === 1 ? "" : "s"} detected
                  {bulkPhoneCount >= MAX_BULK_PHONES
                    ? ` (capped at ${MAX_BULK_PHONES})`
                    : ""}
                  .
                </p>
              </>
            ) : (
              <>
                <label className="mb-2 block text-[13px] font-semibold text-[#374151]">
                  Phone Number
                </label>

                {recipientType === "self" ? (
                  <div className="relative">
                    <span
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2"
                      style={{ color: CN.coral }}
                    >
                      <Phone className="h-4 w-4" strokeWidth={1.75} />
                    </span>
                    <input
                      type="text"
                      value={userPhone}
                      disabled
                      className="h-12 w-full rounded-[12px] border border-[#E5E7EB] bg-[#F9FAFB] pl-10 pr-4 text-[14px] text-[#6B7280] outline-none"
                    />
                  </div>
                ) : (
                  <div
                    className={`relative flex h-12 items-center rounded-[12px] border bg-white ${
                      showPhoneError
                        ? "border-[#F85E5E]"
                        : "border-[#E5E7EB] focus-within:border-[#A144F7]"
                    }`}
                  >
                    <span
                      className="absolute left-3.5"
                      style={{ color: CN.coral }}
                    >
                      <Phone className="h-4 w-4" strokeWidth={1.75} />
                    </span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={13}
                      value={phoneNumber}
                      onChange={(e) =>
                        onPhoneChange(e.target.value.replace(/\D/g, ""))
                      }
                      placeholder="08012345678"
                      aria-invalid={showPhoneError}
                      className="h-full flex-1 bg-transparent pl-10 pr-4 text-[14px] text-[#111111] outline-none placeholder:text-[#9CA3AF]"
                    />
                  </div>
                )}

                {recipientType === "self" && userPhone ? (
                  <p className="mt-2.5 flex items-center gap-1.5 text-[12px] text-[#6B7280]">
                    <Signal
                      className="h-3.5 w-3.5"
                      style={{ color: CN.coral }}
                    />
                    Your registered number:{" "}
                    <span className="font-semibold text-[#111111]">
                      {userPhone}
                    </span>
                  </p>
                ) : null}

                {recipientType === "others" && showPhoneError ? (
                  <p className="mt-2 text-[12px] font-medium text-[#E5484D]">
                    Please enter the full 11-digit number, e.g. 08012345678.
                  </p>
                ) : null}

                <div className="mt-3 rounded-[10px] border border-[#FDE7C7] bg-[#FFF8EC] px-3 py-2 text-[12px] text-[#8A5A00]">
                  <span className="font-semibold">Important:</span> always
                  enter the <span className="font-semibold">full phone number</span>{" "}
                  including the leading 0 (11 digits, e.g. 08012345678). Do not
                  leave out any digits.
                </div>
              </>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onContinue}
          disabled={!canContinue || isLoading}
          className="mt-6 inline-flex h-11 items-center gap-2 rounded-full px-6 text-[13px] font-semibold text-white shadow-[0_12px_28px_rgba(247,72,89,0.35)] transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
          style={{ background: CN.gradient }}
        >
          {isLoading ? "Please wait…" : "Continue"}
          {!isLoading ? <ArrowRight className="h-4 w-4" /> : null}
        </button>
      </div>
    </div>
  );
}
