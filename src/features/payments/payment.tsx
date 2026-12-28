'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import {
  Smartphone,
  Wifi,
  Lightbulb,
  Tv,
  ArrowUpRight,
  GraduationCap,
} from 'lucide-react';
import DashboardNav, { CN } from '@/features/dashboard-nav/dashboard-nav';
import { useActiveUtilityProvider } from '@/queries/utility-provider';

interface PaymentService {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  href: string;
}

const ALL_SERVICES: PaymentService[] = [
  {
    id: 'airtime',
    name: 'Airtime Recharge',
    description: 'Top up mobile credits instantly.',
    icon: <Smartphone className="h-5 w-5 text-white" strokeWidth={1.75} />,
    href: '/payments/airtime',
  },
  {
    id: 'data',
    name: 'Data Bundle Purchase',
    description: 'Stay connected anywhere.',
    icon: <Wifi className="h-5 w-5 text-white" strokeWidth={1.75} />,
    href: '/payments/data',
  },
  {
    id: 'electricity',
    name: 'Electricity Bill Payment',
    description: 'Power up your home.',
    icon: <Lightbulb className="h-5 w-5 text-white" strokeWidth={1.75} />,
    href: '/payments/electricity',
  },
  {
    id: 'cable-tv',
    name: 'Cable TV Subscription',
    description: 'Renew your cable channels.',
    icon: <Tv className="h-5 w-5 text-white" strokeWidth={1.75} />,
    href: '/payments/cable-tv',
  },
  {
    id: 'education',
    name: 'Education',
    description: 'Buy WAEC, NECO and exam pins.',
    icon: <GraduationCap className="h-5 w-5 text-white" strokeWidth={1.75} />,
    href: '/payments/education',
  },
];

export default function PaymentsPage() {
  const { data: utilityProvider } = useActiveUtilityProvider();
  const educationAvailable = utilityProvider?.educationAvailable ?? false;

  const services = useMemo(
    () =>
      educationAvailable
        ? ALL_SERVICES
        : ALL_SERVICES.filter((s) => s.id !== 'education'),
    [educationAvailable],
  );

  return (
    <DashboardNav title="Purchase">
      <div className="mx-auto max-w-[1580px] px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
        {/* Featured banner — dark left for copy; full phone artwork fitted on the right */}
        <section
          className="relative mb-6 min-h-[200px] overflow-hidden rounded-[24px] px-6 py-7 text-white sm:min-h-[220px] sm:px-9 sm:py-8"
          style={{
            background:
              'linear-gradient(115deg, #010127 0%, #080232 45%, #12022e 100%)',
          }}
        >
          <img
            src="/assets/images/payments-banner.png"
            alt=""
            aria-hidden
            className="pointer-events-none absolute inset-y-0 right-0 hidden h-full w-auto max-w-[62%] select-none object-contain object-right md:block"
          />

          <div className="relative z-[1] max-w-[420px]">
            <p
              className="mb-3 text-[11px] font-bold uppercase tracking-[0.2em]"
              style={{ color: CN.welcomeRed }}
            >
              Purchase
            </p>
            <h2 className="text-[28px] font-bold leading-tight tracking-[-0.03em] sm:text-[36px]">
              Make a Purchase
            </h2>
            <p className="mt-2.5 text-[15px] text-white/70">
              Choose a service to purchase
            </p>
          </div>
        </section>

        {/* Service cards */}
        <div className="grid gap-4 md:grid-cols-2">
          {services.map((service) => (
            <Link
              key={service.id}
              href={service.href}
              className="group flex items-center gap-4 rounded-[20px] border border-[#ECEEF3] bg-white px-5 py-5 shadow-[0_8px_24px_rgba(17,17,17,0.05)] transition hover:-translate-y-0.5 hover:border-[#F85E5E] hover:shadow-[0_14px_32px_rgba(17,17,17,0.08)]"
            >
              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition group-hover:scale-105"
                style={{ background: CN.gradient }}
              >
                {service.icon}
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="text-[16px] font-bold tracking-[-0.01em] text-[#111111]">
                  {service.name}
                </h3>
                <p className="mt-0.5 text-[13px] leading-5 text-[#6B7280]">
                  {service.description}
                </p>
              </div>

              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white shadow-[0_8px_18px_rgba(248,94,94,0.35)] transition group-hover:scale-105"
                style={{ background: CN.coral }}
                aria-hidden
              >
                <ArrowUpRight className="h-4 w-4" strokeWidth={2.25} />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </DashboardNav>
  );
}
