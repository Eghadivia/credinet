import Home2Footer from '@/features/home-2/home-2-footer';
import Home2Header from '@/features/home-2/home-2-header';

export default function MarketingPageShell({
  children,
  showHeader = true,
  showFooter = true,
}: {
  children: React.ReactNode;
  showHeader?: boolean;
  showFooter?: boolean;
}) {
  return (
    <main className="u-page relative overflow-hidden">
      <div className="u-page-orbs" aria-hidden />
      <div className="relative">
        {showHeader ? <Home2Header /> : null}
        <div className="u-anim-fade-up">{children}</div>
        {showFooter ? <Home2Footer /> : null}
      </div>
    </main>
  );
}
