import { NetworkProvider } from "@/types/airtime";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { CN } from "@/features/dashboard-nav/dashboard-nav";

interface NetworkProviderCardProps {
  provider: NetworkProvider;
  isSelected: boolean;
  onClick: () => void;
}

export default function NetworkProviderCard({
  provider,
  isSelected,
  onClick,
}: NetworkProviderCardProps) {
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
    >
      <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#F0F0F4] bg-[#FAFAFA]">
        <Image
          src={provider.logo}
          alt={provider.name}
          width={36}
          height={36}
          className="h-9 w-9 object-contain"
        />
      </div>

      <div className="min-w-0 flex-1">
        <h3 className="text-[16px] font-bold tracking-[-0.01em] text-[#111111]">
          {provider.name}
        </h3>
        <p className="mt-0.5 text-[12px] font-medium leading-5 text-[#6B7280]">
          {provider.status}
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
