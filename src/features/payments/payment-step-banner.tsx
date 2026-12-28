import type { ReactNode } from "react";
import { CN } from "@/features/dashboard-nav/dashboard-nav";

/**
 * Shared payment-flow hero — dark base + payments phone artwork on the right
 * (same treatment as /payments hub).
 */
export default function PaymentStepBanner({
  eyebrow,
  title,
  subtitle,
  children,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  children?: ReactNode;
}) {
  return (
    <section
      className="relative mb-5 min-h-[200px] overflow-hidden rounded-[24px] px-6 py-7 text-white sm:min-h-[220px] sm:px-9 sm:py-8"
      style={{
        background:
          "linear-gradient(115deg, #010127 0%, #080232 45%, #12022e 100%)",
      }}
    >
      <img
        src="/assets/images/payments-banner.png"
        alt=""
        aria-hidden
        className="pointer-events-none absolute inset-y-0 right-0 hidden h-full w-auto max-w-[62%] select-none object-contain object-right md:block"
      />

      <div className="relative z-[1] max-w-[520px]">
        <p
          className="mb-3 text-[11px] font-bold uppercase tracking-[0.2em]"
          style={{ color: CN.welcomeRed }}
        >
          {eyebrow}
        </p>
        <h2 className="text-[28px] font-bold leading-tight tracking-[-0.03em] sm:text-[36px]">
          {title}
        </h2>
        {subtitle ? (
          <p className="mt-2.5 max-w-md text-[15px] leading-6 text-white/70">
            {subtitle}
          </p>
        ) : null}
        {children}
      </div>
    </section>
  );
}
