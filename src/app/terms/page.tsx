import Link from 'next/link';
import MarketingPageShell from '@/features/home-2/marketing-page-shell';

const sections = [
  {
    title: '1. Acceptance of Terms',
    body: 'By creating a CrediNet account or using our services, you agree to these Terms of Service. If you do not agree, please do not use the platform.',
  },
  {
    title: '2. Services',
    body: 'CrediNet provides digital recharge and bill payment services including airtime, data, electricity, and cable TV payments. Service availability may vary by network provider and location.',
  },
  {
    title: '3. Account Responsibilities',
    body: 'You are responsible for keeping your login credentials secure and for all activity under your account. Provide accurate registration details and notify us promptly of any unauthorized access.',
  },
  {
    title: '4. Payments and Transactions',
    body: 'All payments are processed through approved payment channels. Transactions are generally final once confirmed by the relevant provider. Failed or incomplete transactions may be reviewed for refund according to our refund policy.',
  },
  {
    title: '5. Prohibited Use',
    body: 'You may not use CrediNet for fraudulent activity, money laundering, unauthorized access attempts, or any activity that violates applicable laws or third-party provider rules.',
  },
  {
    title: '6. Service Changes',
    body: 'We may update, suspend, or discontinue features as needed for security, compliance, or operational reasons. Material changes to these terms will be reflected on this page.',
  },
  {
    title: '7. Contact',
    body: 'For questions about these Terms, contact CrediNet support through the channels listed on our website.',
  },
];

export default function TermsPage() {
  return (
    <MarketingPageShell showHeader={false} showFooter={false}>
      <section className="px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <div className="u-card u-anim-fade-up mx-auto max-w-3xl p-8 sm:p-10">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#ee1c25]">
            Legal
          </p>
          <h1 className="mt-3 text-3xl font-black tracking-tight text-[#111111] sm:text-4xl">
            Terms of Service
          </h1>
          <p className="mt-4 text-base leading-7 text-[#4d4d55]">
            Last updated: July 13, 2026
          </p>

          <div className="mt-10 space-y-8">
            {sections.map((section, index) => (
              <div
                key={section.title}
                className="u-anim-fade-up"
                style={{ animationDelay: `${index * 80}ms` }}
              >
                <h2 className="text-xl font-bold text-[#171717]">
                  {section.title}
                </h2>
                <p className="mt-3 text-base leading-7 text-[#4d4d55]">
                  {section.body}
                </p>
              </div>
            ))}
          </div>

          <p className="mt-12 text-sm text-[#77777c]">
            Also read our{' '}
            <Link href="/privacy" className="font-semibold text-[#ee1c25] underline">
              Privacy Policy
            </Link>
            .
          </p>
        </div>
      </section>
    </MarketingPageShell>
  );
}
