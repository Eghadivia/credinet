"use client";

import { X } from "lucide-react";

type TransactionDetailsModalHeaderProps = {
  onClose: () => void;
  titleId?: string;
};

/**
 * Matches CrediNet Transaction Details modal header —
 * uses the provided lavender/cyan banner artwork.
 */
export function TransactionDetailsModalHeader({
  onClose,
  titleId = "tx-details-title",
}: TransactionDetailsModalHeaderProps) {
  return (
    <div className="relative overflow-hidden border-b border-[#ECEEF4] px-6 pb-5 pt-8">
      <img
        src="/assets/images/transaction-detail-header-bg.png"
        alt=""
        aria-hidden
        className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover object-top"
      />

      <button
        type="button"
        onClick={onClose}
        className="absolute right-4 top-4 z-[2] inline-flex h-8 w-8 items-center justify-center text-black transition hover:opacity-60"
        aria-label="Close"
      >
        <X className="h-5 w-5" strokeWidth={1.5} />
      </button>

      <h2
        id={titleId}
        className="relative z-[1] text-center text-[18px] font-bold tracking-[-0.01em] text-black"
      >
        Transaction Details
      </h2>
      <p className="relative z-[1] mt-1.5 text-center text-[13px] leading-5 text-[#6B7280]">
        View full information about this transaction.
      </p>
    </div>
  );
}
