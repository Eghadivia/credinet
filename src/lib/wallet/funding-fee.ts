import type { VirtualAccount } from "@/services/wallet.api";

export function formatNaira(amount: number, compact = false) {
  const n = Number(amount || 0);
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: compact && Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(n);
}

export function formatPercent(value: number) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "";
  return `${n.toLocaleString("en-NG", {
    maximumFractionDigits: 4,
    minimumFractionDigits: 0,
  })}%`;
}

/** Short badge like VTUGate: "₦20 fee" or "0.55% fee". */
export function fundingFeeBadge(acct: Pick<
  VirtualAccount,
  "feeType" | "feeFlat" | "feePercent"
>) {
  const hasFlat =
    typeof acct.feeFlat === "number" && Number.isFinite(acct.feeFlat);
  const hasPercent =
    typeof acct.feePercent === "number" && Number.isFinite(acct.feePercent);
  if (hasFlat && hasPercent) {
    return `${formatNaira(acct.feeFlat!, true)} + ${formatPercent(acct.feePercent!)} fee`;
  }
  if (hasPercent) {
    return `${formatPercent(acct.feePercent!)} fee`;
  }
  if (hasFlat) {
    return `${formatNaira(acct.feeFlat!, true)} fee`;
  }
  return null;
}

export function fundingFeeDeduction(
  sendAmount: number,
  acct: Pick<VirtualAccount, "feeFlat" | "feePercent">,
) {
  const send = Number(sendAmount);
  if (!Number.isFinite(send) || send <= 0) {
    return { deducted: 0, net: 0 };
  }
  let deducted = 0;
  if (typeof acct.feeFlat === "number" && Number.isFinite(acct.feeFlat)) {
    deducted += acct.feeFlat;
  }
  if (typeof acct.feePercent === "number" && Number.isFinite(acct.feePercent)) {
    deducted += (send * acct.feePercent) / 100;
  }
  deducted = Math.round(deducted * 100) / 100;
  const net = Math.max(0, Math.round((send - deducted) * 100) / 100);
  return { deducted, net };
}
