import Link from 'next/link';
import MarketingPageShell from '@/features/home-2/marketing-page-shell';

const sections = [
  {
    title: '1. Information We Collect',
    body: 'We collect account details such as your name, email address, phone number, and transaction history needed to provide recharge and bill payment services.',
  },
  {
    title: '2. How We Use Your Information',
    body: 'We use your information to create and manage your account, process payments, prevent fraud, provide customer support, and improve platform reliability and security.',
  },
  {
    title: '3. Sharing of Information',
    body: 'We may share necessary transaction details with payment processors, telecom providers, and billers to complete your requests. We do not sell your personal information.',
  },
  {
    title: '4. Data Security',
    body: 'We use industry-standard safeguards to protect your data in transit and at rest. No method of transmission is fully secure, so please keep your credentials private.',
  },
  {
    title: '5. Data Retention',
    body: 'We retain account and transaction records for as long as needed to provide services, meet legal obligations, resolve disputes, and enforce our agreements.',
  },
  {
    title: '6. Your Choices',
    body: 'You may request account updates or support for privacy-related questions through CrediNet support channels. Some records may need to be retained for compliance.',
  },
  {
    title: '7. Contact',
    body: 'For privacy inquiries, contact CrediNet support through the channels listed on our website.',
  },
];

export default function PrivacyPage() {
  return (
    <MarketingPageShell showHeader={false} showFooter={false}>
      <section className="px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <div className="u-card u-anim-fade-up mx-auto max-w-3xl p-8 sm:p-10">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#ee1c25]">
            Legal
          </p>
          <h1 className="mt-3 text-3xl font-black tracking-tight text-[#111111] sm:text-4xl">
            Privacy Policy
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
            <Link href="/terms" className="font-semibold text-[#ee1c25] underline">
              Terms of Service
            </Link>
            .
          </p>
        </div>
      </section>
    </MarketingPageShell>
  );
}
