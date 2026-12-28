import { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CN } from "@/features/dashboard-nav/dashboard-nav";

interface ServiceCardProps {
  icon: ReactNode;
  title: string;
  description: string;
  href: string;
}

export default function ServiceCard({
  icon,
  title,
  description,
  href,
}: ServiceCardProps) {
  return (
    <Link href={href} className="block h-full">
      <div className="group flex h-full flex-col rounded-[20px] border border-[#ECEEF3] bg-white p-5 shadow-[0_8px_24px_rgba(17,17,17,0.05)] transition hover:-translate-y-0.5 hover:shadow-[0_14px_32px_rgba(17,17,17,0.08)]">
        <div
          className="mb-4 flex h-11 w-11 items-center justify-center rounded-full transition group-hover:scale-105"
          style={{ background: CN.gradient }}
        >
          {icon}
        </div>
        <h3 className="mb-1.5 text-[15px] font-bold tracking-[-0.01em] text-[#111111]">
          {title}
        </h3>
        <p className="mb-5 flex-1 text-[13px] leading-5 text-[#6B7280]">
          {description}
        </p>
        <span
          className="inline-flex items-center gap-1 text-[13px] font-semibold transition group-hover:gap-1.5"
          style={{ color: CN.magenta }}
        >
          Start now <ArrowRight className="h-3.5 w-3.5" />
        </span>
      </div>
    </Link>
  );
}
