'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import useEmblaCarousel from 'embla-carousel-react';
import {
  ChevronLeft,
  ChevronRight,
  Headphones,
  LockKeyhole,
  ShieldCheck,
  Zap,
} from 'lucide-react';

const slideImages = [
  '/assets/images/home-2/slider_0.png',
  '/assets/images/home-2/slider_1.png',
  '/assets/images/home-2/slider_2.png',
  '/assets/images/home-2/slider_3.png',
  '/assets/images/home-2/slider_4.png',
];

const slides = slideImages.map((image, index) => ({
  id: index + 1,
  eyebrow: 'All your payments in one place',
  title: (
    <>
      Top up.
      <br />
      Power on.
    </>
  ),
  copy:
    'Pay airtime, data, electricity and cable bills with one clean, secure dashboard built for everyday Nigerians.',
  image,
  imageAlt: `CrediNet service slide ${index + 1}`,
}));

const serviceCards = [
  {
    eyebrow: 'Airtime',
    label: 'Top up',
    title: 'MTN',
    copy: 'Instant top up',
    className: 'bg-[#fff1bd] text-[#11112a]',
    logo: '/assets/images/home-2/mtv.png',
    logoClassName: 'h-9 w-20',
  },
  {
    eyebrow: 'Premium',
    label: '',
    title: 'DStv',
    copy: 'Renewed',
    className:
      'bg-gradient-to-br from-[#c957ff] via-[#a638f0] to-[#8528ee] text-white',
    logo: '/assets/images/home-2/dstv.png',
    logoClassName: 'h-7 w-12',
  },
  {
    eyebrow: 'Data Bundle',
    label: '',
    title: '10GB',
    copy: 'Active 30 days',
    className:
      'bg-gradient-to-br from-[#58ccfa] to-[#24a9ed] text-white',
    logo: '/assets/images/home-2/wifi.png',
    logoClassName: 'h-8 w-8',
  },
];

const trustItems = [
  {
    title: 'Secure & Encrypted',
    copy: 'Your data is always protected',
    icon: ShieldCheck,
  },
  {
    title: 'Instant Payments',
    copy: 'Pay in seconds and get value instantly',
    icon: Zap,
  },
  {
    title: '24/7 Support',
    copy: "We're here anytime, anywhere",
    icon: Headphones,
  },
  {
    title: '100% Reliable',
    copy: 'Trusted by thousands across Nigeria',
    icon: LockKeyhole,
  },
];

const statItems = [
  {
    value: 1,
    suffix: 'M+',
    decimals: 0,
    label: 'Successful transactions',
    icon: '/assets/images/home-2/b1.png',
  },
  {
    value: 30,
    suffix: 'k',
    decimals: 0,
    label: 'Happy customers',
    icon: '/assets/images/home-2/b2.png',
  },
  {
    value: 99.98,
    suffix: '%',
    decimals: 2,
    label: 'Platform uptime',
    icon: '/assets/images/home-2/b3.png',
  },
  {
    value: 100,
    suffix: 'M',
    decimals: 0,
    label: 'Airtime and bills processed',
    icon: '/assets/images/home-2/b4.png',
  },
];

function AnimatedStatValue({
  value,
  suffix,
  decimals,
}: Pick<(typeof statItems)[number], 'value' | 'suffix' | 'decimals'>) {
  const [displayValue, setDisplayValue] = useState(0);
  const valueRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const element = valueRef.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;

        observer.disconnect();

        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          setDisplayValue(value);
          return;
        }

        const duration = 4000;
        const startTime = performance.now();

        const animate = (currentTime: number) => {
          const progress = Math.min((currentTime - startTime) / duration, 1);
          const easedProgress = 1 - Math.pow(1 - progress, 3);
          setDisplayValue(value * easedProgress);

          if (progress < 1) {
            window.requestAnimationFrame(animate);
          }
        };

        window.requestAnimationFrame(animate);
      },
      { threshold: 0.35 },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [value]);

  return (
    <p
      ref={valueRef}
      className="text-2xl font-black leading-none tracking-[-0.04em] text-[#7c3aed] sm:text-[1.7rem]"
    >
      {displayValue.toFixed(decimals)}{suffix}
    </p>
  );
}

function ServiceCard({
  eyebrow,
  label,
  title,
  copy,
  className,
  logo,
  logoClassName,
}: (typeof serviceCards)[number]) {
  return (
    <article
      className={`flex min-h-[142px] items-center justify-between gap-3 rounded-[24px] p-5 shadow-[0_18px_45px_rgba(71,72,130,0.1)] laptop:min-h-[104px] laptop:gap-2 laptop:rounded-[18px] laptop:p-3 lg:min-h-[112px] lg:rounded-[20px] lg:p-3.5 xl:min-h-[126px] xl:gap-2.5 xl:rounded-[22px] xl:p-4 2xl:min-h-[142px] 2xl:gap-3 2xl:rounded-[24px] 2xl:p-5 ${className}`}
    >
      <div className="min-w-0">
        <p className="text-sm font-medium opacity-90 laptop:text-[10.5px] lg:text-[11px] xl:text-xs 2xl:text-sm">
          {eyebrow}
        </p>
        {label ? (
          <p className="text-sm font-medium opacity-90 laptop:text-[10.5px] lg:text-[11px] xl:text-xs 2xl:text-sm">
            {label}
          </p>
        ) : null}
        <h3 className="mt-2 text-[28px] font-extrabold leading-none laptop:mt-1 laptop:text-[19px] lg:mt-1.5 lg:text-[21px] xl:text-[24px] 2xl:mt-2 2xl:text-[28px]">
          {title}
        </h3>
        <p className="mt-3 text-sm leading-5 opacity-90 laptop:mt-1.5 laptop:text-[10.5px] laptop:leading-3.5 lg:mt-2 lg:text-[11px] lg:leading-4 xl:mt-2.5 xl:text-xs xl:leading-4 2xl:mt-3 2xl:text-sm 2xl:leading-5">
          {copy}
        </p>
      </div>
      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white/85 laptop:h-9 laptop:w-9 lg:h-10 lg:w-10 xl:h-12 xl:w-12 2xl:h-14 2xl:w-14">
        <img
          src={logo}
          alt=""
          aria-hidden="true"
          className={`object-contain laptop:scale-[0.68] lg:scale-75 xl:scale-90 2xl:scale-100 ${logoClassName}`}
        />
      </div>
    </article>
  );
}

export default function Home2Hero() {
  const [activeSlide, setActiveSlide] = useState(0);
  const [carouselRef, carouselApi] = useEmblaCarousel({
    align: 'start',
    duration: 28,
    loop: true,
  });
  const slide = slides[activeSlide];

  useEffect(() => {
    if (!carouselApi) return;

    const updateActiveSlide = () => {
      setActiveSlide(carouselApi.selectedScrollSnap());
    };

    updateActiveSlide();
    carouselApi.on('select', updateActiveSlide);
    carouselApi.on('reInit', updateActiveSlide);

    return () => {
      carouselApi.off('select', updateActiveSlide);
      carouselApi.off('reInit', updateActiveSlide);
    };
  }, [carouselApi]);

  useEffect(() => {
    if (
      !carouselApi ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      carouselApi.scrollNext();
    }, 6000);

    return () => window.clearTimeout(timer);
  }, [activeSlide, carouselApi]);

  const showPrevious = () => {
    carouselApi?.scrollPrev();
  };

  const showNext = () => {
    carouselApi?.scrollNext();
  };

  return (
    <>
      <section
        aria-label="CrediNet payment services"
        className="relative overflow-hidden bg-[linear-gradient(90deg,#dff2ff_0%,#e5e5ff_52%,#defafa_100%)]"
      >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_52%_30%,rgba(204,186,255,0.2),transparent_29%),radial-gradient(circle_at_95%_32%,rgba(203,249,255,0.35),transparent_25%)]" />

      <div className="relative mx-auto max-w-[1600px] px-4 pb-7 pt-10 sm:px-6 sm:pt-12 laptop:px-5 laptop:pb-7 laptop:pt-9 lg:px-6 lg:pt-10 xl:px-8 xl:pb-8 xl:pt-12 2xl:px-10 2xl:pb-9 2xl:pt-16">
        <div className="grid min-w-0 items-start gap-10 md:grid-cols-2 md:items-center md:gap-8 laptop:grid-cols-[minmax(0,0.92fr)_minmax(0,0.82fr)_minmax(0,1.26fr)] laptop:items-center laptop:gap-3.5 lg:gap-4 xl:grid-cols-[minmax(0,0.96fr)_minmax(0,0.88fr)_minmax(0,1.16fr)] xl:gap-5 2xl:grid-cols-[1fr_1fr_1fr] 2xl:items-start 2xl:gap-0">
          <div
            key={`copy-${slide.id}`}
            className="mx-auto min-w-0 w-full max-w-[560px] text-center md:mx-0 md:text-left"
          >
            <p className="inline-flex max-w-full justify-center rounded-full bg-gradient-to-r from-[#f2eaff] to-[#f8eaff] px-5 py-3 text-center text-[9px] font-bold uppercase tracking-[0.16em] text-[#321494] sm:px-6 sm:text-xs sm:tracking-[0.24em] md:px-4 md:py-2.5 md:text-[10px] md:tracking-[0.16em] laptop:px-3.5 laptop:py-2 laptop:text-[9px] laptop:tracking-[0.12em] lg:px-4 lg:py-2.5 lg:text-[10px] lg:tracking-[0.14em] xl:px-5 xl:py-3 xl:text-[11px] xl:tracking-[0.2em] 2xl:px-6 2xl:text-xs 2xl:tracking-[0.24em]">
              {slide.eyebrow}
            </p>
            <h1 className="mt-7 text-[3.25rem] font-extrabold leading-[0.98] tracking-[-0.055em] text-[#090934] sm:text-[4.25rem] md:mt-5 md:text-[3.5rem] laptop:mt-4 laptop:text-[2.65rem] lg:mt-5 lg:text-[2.85rem] xl:mt-6 xl:text-[3.75rem] 2xl:mt-7 2xl:text-[5rem]">
              {slide.title}
            </h1>
            <p className="mx-auto mt-6 max-w-[500px] text-base leading-8 text-[#4e506d] sm:text-lg md:mx-0 md:mt-4 md:text-base md:leading-7 laptop:mt-3.5 laptop:text-sm laptop:leading-6 lg:mt-4 lg:text-[15px] lg:leading-7 xl:mt-5 xl:text-base xl:leading-8 2xl:mt-7 2xl:text-lg 2xl:leading-9">
              {slide.copy}
            </p>

            <div className="mt-8 flex flex-col justify-center gap-4 sm:flex-row md:mt-6 md:justify-start md:gap-3 laptop:mt-5 laptop:gap-2 lg:mt-6 lg:gap-2.5 xl:mt-7 xl:gap-4 2xl:mt-8">
              <Link
                href="/signup"
                className="inline-flex h-14 items-center justify-center whitespace-nowrap rounded-full bg-gradient-to-r from-[#ff4656] via-[#ee3fa0] to-[#862bf5] px-9 text-base font-extrabold tracking-[-0.01em] text-white shadow-[0_15px_34px_rgba(169,53,230,0.24)] md:h-12 md:px-6 md:text-sm laptop:h-10 laptop:px-4 laptop:text-[13px] lg:h-11 lg:px-5 lg:text-sm xl:h-12 xl:px-7 xl:text-[15px] 2xl:h-14 2xl:px-9 2xl:text-base"
              >
                Create Account
              </Link>
              <Link
                href="/login"
                className="inline-flex h-14 shrink-0 items-center justify-center whitespace-nowrap rounded-full bg-white px-10 text-base font-extrabold tracking-[-0.01em] text-[#7025e8] shadow-[0_12px_30px_rgba(46,48,100,0.08)] md:h-12 md:px-6 md:text-sm laptop:h-10 laptop:px-4 laptop:text-[13px] lg:h-11 lg:px-5 lg:text-sm xl:h-12 xl:px-7 xl:text-[15px] 2xl:h-14 2xl:px-10 2xl:text-base"
              >
                Sign in
              </Link>
            </div>
          </div>

          <div className="relative mx-auto min-w-0 w-full max-w-[520px] md:max-w-[330px] md:px-4 laptop:max-w-[255px] laptop:px-2.5 lg:max-w-[285px] lg:px-3 xl:max-w-[360px] xl:px-4 2xl:max-w-[420px] 2xl:px-0">
            <div
              ref={carouselRef}
              className="aspect-[941/1393] h-[539px] mx-auto touch-pan-y overflow-hidden rounded-[34px] bg-[#ded3ff] shadow-[0_24px_65px_rgba(87,68,155,0.13)] [transform:translateZ(0)] md:h-auto md:w-full md:rounded-[28px] laptop:rounded-[24px] lg:rounded-[26px] xl:rounded-[30px] 2xl:h-[539px] 2xl:w-auto 2xl:rounded-[34px]"
            >
              <div className="flex h-full cursor-grab select-none [backface-visibility:hidden] [will-change:transform] active:cursor-grabbing">
                {slides.map((item) => (
                  <div key={item.id} className="h-full min-w-0 shrink-0 grow-0 basis-full">
                    <img
                      src={'https://djhggb6nly6vl.cloudfront.net' + item.image}
                      alt={item.imageAlt}
                      draggable={false}
                      className="h-full w-full object-cover [backface-visibility:hidden]"
                    />
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              aria-label="Show previous slide"
              onClick={showPrevious}
              className="absolute left-0 top-1/2 z-10 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[#121438] shadow-[0_10px_28px_rgba(32,34,78,0.14)] transition hover:scale-105 md:left-4 md:h-10 md:w-10 laptop:left-2.5 laptop:h-8 laptop:w-8 lg:left-3 lg:h-9 lg:w-9 xl:left-4 xl:h-10 xl:w-10 2xl:left-0 2xl:h-12 2xl:w-12"
            >
              <ChevronLeft className="h-6 w-6 md:h-5 md:w-5 laptop:h-4 laptop:w-4 xl:h-5 xl:w-5 2xl:h-6 2xl:w-6" />
            </button>
            <button
              type="button"
              aria-label="Show next slide"
              onClick={showNext}
              className="absolute right-0 top-1/2 z-10 flex h-12 w-12 translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[#121438] shadow-[0_10px_28px_rgba(32,34,78,0.14)] transition hover:scale-105 md:right-4 md:h-10 md:w-10 laptop:right-2.5 laptop:h-8 laptop:w-8 lg:right-3 lg:h-9 lg:w-9 xl:right-4 xl:h-10 xl:w-10 2xl:right-0 2xl:h-12 2xl:w-12"
            >
              <ChevronRight className="h-6 w-6 md:h-5 md:w-5 laptop:h-4 laptop:w-4 xl:h-5 xl:w-5 2xl:h-6 2xl:w-6" />
            </button>

            <div
              className="mt-5 flex items-center justify-center gap-2 md:mt-4 laptop:mt-3 lg:mt-3.5 xl:mt-4 2xl:mt-5"
              role="tablist"
              aria-label="Choose hero slide"
            >
              {slides.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-label={`Show slide ${index + 1}`}
                  aria-selected={activeSlide === index}
                  onClick={() => carouselApi?.scrollTo(index)}
                  className={`h-2.5 rounded-full transition-all ${
                    activeSlide === index
                      ? 'w-6 bg-[#8332ef]'
                      : 'w-2.5 bg-[#e8e4f6] hover:bg-[#cfc5ee]'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="grid min-w-0 gap-5 md:col-span-2 md:grid-cols-[1.3fr_0.9fr] md:gap-4 laptop:col-span-1 laptop:grid-cols-[1.24fr_0.9fr] laptop:gap-2.5 lg:gap-3 xl:grid-cols-[1.2fr_0.86fr] xl:gap-4 2xl:gap-5">
            <div className="rounded-[30px] bg-white p-6 shadow-[0_24px_70px_rgba(61,64,120,0.1)] sm:p-7 laptop:rounded-[22px] laptop:p-3.5 lg:rounded-[24px] lg:p-4 xl:rounded-[28px] xl:p-5 2xl:rounded-[30px] 2xl:p-7">
              <p className="text-sm font-medium uppercase tracking-wide text-[#838397] laptop:text-[10px] lg:text-[11px] xl:text-xs 2xl:text-sm">
                Payment
              </p>
              <h2 className="mt-2 text-[42px] font-extrabold leading-[1.05] tracking-[-0.04em] text-[#08082f] laptop:mt-1 laptop:text-[25px] lg:mt-1.5 lg:text-[28px] xl:text-[34px] 2xl:mt-2 2xl:text-[42px]">
                Quick
                <br />
                top up
              </h2>

              <div className="mt-6 grid grid-cols-4 gap-2 laptop:mt-3.5 laptop:gap-1 xl:mt-5 xl:gap-1.5 2xl:mt-6 2xl:gap-2">
                {['MTN', 'Airtel', 'Glo', '9mobile'].map((network, index) => (
                  <div
                    key={network}
                    className={`flex h-10 items-center justify-center rounded-full text-xs font-medium laptop:h-7 laptop:px-1 laptop:text-[9.5px] lg:h-8 lg:text-[10px] xl:h-9 xl:text-[11px] 2xl:h-10 2xl:text-xs ${
                      index === 0
                        ? 'bg-[#ff6268] text-white'
                        : 'bg-[#f5f5f8] text-[#555568]'
                    }`}
                  >
                    {network}
                  </div>
                ))}
              </div>

              <div className="mt-7 space-y-5 laptop:mt-3.5 laptop:space-y-2.5 lg:mt-4 lg:space-y-3 xl:mt-5 xl:space-y-4 2xl:mt-7 2xl:space-y-5">
                <label className="block">
                  <span className="text-sm font-medium text-[#303047] laptop:text-[11px] lg:text-xs xl:text-[13px] 2xl:text-sm">
                    Phone number
                  </span>
                  <span className="mt-2 flex h-14 items-center rounded-2xl border border-[#e8e8ef] bg-[#fbfbfc] px-4 text-base font-semibold text-[#18182b] laptop:mt-1 laptop:h-9 laptop:rounded-xl laptop:px-2.5 laptop:text-xs lg:mt-1.5 lg:h-10 lg:px-3 lg:text-sm xl:h-12 xl:px-3.5 xl:text-[15px] 2xl:mt-2 2xl:h-14 2xl:rounded-2xl 2xl:px-4 2xl:text-base">
                    0802 345 6789
                  </span>
                </label>
                <label className="block">
                  <span className="text-sm font-medium text-[#303047] laptop:text-[11px] lg:text-xs xl:text-[13px] 2xl:text-sm">
                    Amount
                  </span>
                  <span className="mt-2 flex h-14 items-center rounded-2xl border border-[#e8e8ef] bg-[#fbfbfc] px-4 text-base font-semibold text-[#18182b] laptop:mt-1 laptop:h-9 laptop:rounded-xl laptop:px-2.5 laptop:text-xs lg:mt-1.5 lg:h-10 lg:px-3 lg:text-sm xl:h-12 xl:px-3.5 xl:text-[15px] 2xl:mt-2 2xl:h-14 2xl:rounded-2xl 2xl:px-4 2xl:text-base">
                    ₦2,000
                  </span>
                </label>
              </div>

              <Link
                href="/signup"
                className="mt-7 flex h-14 w-full items-center justify-center rounded-full bg-gradient-to-r from-[#ff4656] via-[#ee3fa0] to-[#862bf5] text-base font-extrabold tracking-[-0.01em] text-white shadow-[0_14px_32px_rgba(169,53,230,0.2)] laptop:mt-4 laptop:h-10 laptop:text-[13px] lg:mt-5 lg:h-11 lg:text-sm xl:mt-6 xl:h-12 xl:text-[15px] 2xl:mt-7 2xl:h-14 2xl:text-base"
              >
                Continue to Pay
              </Link>
            </div>

            <div className="grid gap-4 sm:grid-cols-3 md:grid-cols-1 laptop:gap-2.5 lg:gap-3 xl:gap-3.5 2xl:gap-4">
              {serviceCards.map((card) => (
                <ServiceCard key={card.title} {...card} />
              ))}
            </div>
          </div>
        </div>

        <div className="mx-auto mt-10 max-w-[1360px] rounded-[30px] bg-white px-5 py-5 shadow-[0_18px_55px_rgba(63,68,132,0.08)] sm:px-7 laptop:mt-7 laptop:rounded-[24px] laptop:px-4 laptop:py-3.5 lg:mt-8 lg:rounded-[26px] lg:px-5 lg:py-4 xl:mt-10 xl:px-7 xl:py-5 2xl:mt-12 2xl:rounded-[30px]">
          <div className="grid gap-3 sm:grid-cols-2 laptop:grid-cols-4">
            {trustItems.map((item, index) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.title}
                  className={`flex items-center gap-4 px-3 py-2 laptop:gap-2.5 laptop:px-2 lg:gap-3 lg:px-2.5 xl:gap-4 xl:px-3 ${
                    index > 0 ? 'laptop:border-l laptop:border-[#eceaf4]' : ''
                  }`}
                >
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#f5edff] text-[#8332ef] laptop:h-10 laptop:w-10 lg:h-11 lg:w-11 xl:h-12 xl:w-12 2xl:h-14 2xl:w-14">
                    <Icon className="h-7 w-7 laptop:h-5 laptop:w-5 xl:h-6 xl:w-6 2xl:h-7 2xl:w-7" strokeWidth={1.8} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-[#11122f] laptop:text-xs lg:text-[13px] xl:text-sm">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs leading-5 text-[#5d5f7a] laptop:text-[10.5px] laptop:leading-3.5 lg:text-[11px] lg:leading-4 xl:text-xs xl:leading-5">
                      {item.copy}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        </div>
      </section>

      <section
        aria-label="CrediNet platform statistics"
        className="bg-[#f8f8ff] px-4 py-5 sm:px-6 sm:py-6 lg:px-8"
      >
        <div className="mx-auto max-w-[1360px] rounded-[30px] bg-white px-5 py-6 shadow-[0_18px_55px_rgba(63,68,132,0.08)] sm:px-7 laptop:px-5 laptop:py-5 lg:px-6 xl:px-8 xl:py-6 2xl:px-9">
          <div className="grid gap-6 sm:grid-cols-2 laptop:grid-cols-4 laptop:gap-2.5 lg:gap-3 xl:gap-4">
            {statItems.map((item, index) => (
              <div
                key={item.label}
                className={`flex items-center gap-4 px-3 py-2 laptop:gap-2.5 laptop:px-2 lg:gap-3 lg:px-2.5 xl:gap-4 xl:px-3 ${
                  index > 0 ? 'laptop:border-l laptop:border-[#eceaf4] laptop:pl-4 lg:pl-5 xl:pl-7' : ''
                }`}
              >
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#f5edff] sm:h-16 sm:w-16 laptop:h-11 laptop:w-11 lg:h-12 lg:w-12 xl:h-14 xl:w-14 2xl:h-16 2xl:w-16">
                  <img
                    src={item.icon}
                    alt=""
                    aria-hidden="true"
                    className="h-7 w-7 object-contain sm:h-8 sm:w-8 laptop:h-5 laptop:w-5 lg:h-6 lg:w-6 xl:h-7 xl:w-7 2xl:h-8 2xl:w-8"
                  />
                </div>
                <div className="min-w-0">
                  <AnimatedStatValue
                    value={item.value}
                    suffix={item.suffix}
                    decimals={item.decimals}
                  />
                  <p className="mt-1 text-xs font-medium leading-5 text-[#22223a] sm:text-sm laptop:text-[11px] laptop:leading-4 lg:text-xs xl:text-sm">
                    {item.label}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
