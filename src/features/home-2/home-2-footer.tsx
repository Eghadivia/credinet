import Link from 'next/link';

const footerGroups = [
  {
    title: 'Product',
    links: [
      { label: 'Airtime', href: '/signup' },
      { label: 'Data', href: '/signup' },
      { label: 'Bills', href: '/signup' },
      { label: 'Cable TV', href: '/signup' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About', href: '/#how-it-works' },
      { label: 'Contact', href: '/#faq' },
      { label: 'Support', href: '/faq' },
      { label: 'Careers', href: '/#how-it-works' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Terms', href: '/terms' },
      { label: 'Privacy', href: '/privacy' },
      { label: 'Refunds', href: '/terms' },
      { label: 'Security', href: '/security' },
    ],
  },
];

export default function Home2Footer() {
  return (
    <footer className="bg-[#0B014B] px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-18">
      <div className="mx-auto grid max-w-[1120px] gap-12 lg:grid-cols-[1.2fr_2fr] lg:gap-16">
        <div className="max-w-[320px]">
          <Link href="/">
            <img
              src="/assets/images/newlogo.png"
              alt="CrediNet"
              className="h-12 w-auto cursor-pointer"
            />
          </Link>
          <p className="mt-8 text-[1.05rem] leading-8 text-white">
            A smarter way to recharge, pay bills and stay connected.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
          {footerGroups.map((group) => (
            <div key={group.title}>
              <h3 className="text-[1.1rem] font-black text-white">
                {group.title}
              </h3>
              <ul className="mt-6 space-y-5 text-[1.05rem] text-white">
                {group.links.map((item) => (
                  <li key={item.label}>
                    <Link href={item.href} className="transition hover:text-[#ffd7f2]">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </footer>
  );
}
