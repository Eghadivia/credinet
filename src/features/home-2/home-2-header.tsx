'use client';

import Link from 'next/link';
import { Menu } from 'lucide-react';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTrigger,
} from '@/components/ui/sheet';

const navLinks = [
  { href: '/#services', label: 'Services' },
  { href: '/#how-it-works', label: 'How it works' },
  { href: '/#security', label: 'Security' },
  { href: '/#faq', label: 'FAQ' },
];

export default function Home2Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#0B014B] backdrop-blur-md">
      <div className="mx-auto flex h-20 max-w-[1280px] items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center">
          <img
            src="/assets/images/newlogo.png"
            alt="CrediNet"
            className="h-10 w-auto sm:h-12"
          />
        </Link>

        <nav className="hidden items-center gap-5 text-[15px] font-medium text-white md:flex lg:gap-9 lg:text-[18px] xl:gap-10 xl:text-[19px]">
          {navLinks.map((link) => (
            <Link key={link.href} href={link.href} className="whitespace-nowrap transition hover:text-[#ffd7f2]">
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex lg:gap-4">
          <Link href="/login" className="whitespace-nowrap text-sm font-medium text-white underline-offset-4 hover:underline lg:text-[15px]">
            Sign in
          </Link>
          <Link
            href="/signup"
            className="inline-flex h-10 items-center justify-center whitespace-nowrap rounded-full bg-gradient-to-r from-[#ff4b4b] via-[#ee4cae] to-[#7c3aed] px-5 text-sm font-extrabold tracking-[-0.01em] text-white shadow-[0_12px_32px_rgba(164,55,255,0.22)] lg:h-12 lg:px-7 lg:text-[15px] xl:h-13 xl:px-8"
          >
            Create Account
          </Link>
        </div>

        <div className="flex items-center gap-3 md:hidden">
          <Link href="/login" className="text-sm font-medium text-white">
            Sign in
          </Link>
          <Link
            href="/signup"
            className="inline-flex h-10 items-center justify-center rounded-full bg-gradient-to-r from-[#ff4b4b] via-[#ee4cae] to-[#7c3aed] px-4 text-sm font-extrabold tracking-[-0.01em] text-white"
          >
            Create Account
          </Link>
          <Sheet>
            <SheetTrigger asChild>
              <button
                type="button"
                aria-label="Open menu"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 text-white"
              >
                <Menu className="h-5 w-5" />
              </button>
            </SheetTrigger>
            <SheetContent
              side="right"
              className="w-[88%] max-w-80 border-l border-white/10 bg-[#0B014B] p-0"
            >
              <div className="flex h-full flex-col px-6 py-8">
                <img
                  src="/assets/images/newlogo.png"
                  alt="CrediNet"
                  className="h-10 w-fit"
                />
                <nav className="mt-8 flex flex-col gap-3">
                  {navLinks.map((link) => (
                    <SheetClose asChild key={link.href}>
                      <Link
                        href={link.href}
                        className="rounded-2xl border border-white/10 px-4 py-4 text-base font-semibold text-white"
                      >
                        {link.label}
                      </Link>
                    </SheetClose>
                  ))}
                </nav>
                <div className="mt-auto grid gap-3">
                  <SheetClose asChild>
                    <Link
                      href="/login"
                      className="inline-flex h-12 items-center justify-center rounded-full border border-white/20 text-sm font-extrabold tracking-[-0.01em] text-white"
                    >
                      Sign in
                    </Link>
                  </SheetClose>
                  <SheetClose asChild>
                    <Link
                      href="/signup"
                      className="inline-flex h-12 items-center justify-center rounded-full bg-gradient-to-r from-[#ff4b4b] via-[#ee4cae] to-[#7c3aed] text-sm font-extrabold tracking-[-0.01em] text-white"
                    >
                      Create Account
                    </Link>
                  </SheetClose>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
