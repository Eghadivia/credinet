import { cn } from '@/lib/utils';

/** Soft pastel page canvas matching the home-2-hero atmosphere. */
export default function SoftPageShell({
  children,
  className,
  contentClassName,
  withOrbs = true,
}: {
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
  withOrbs?: boolean;
}) {
  return (
    <div className={cn('u-page relative', className)}>
      {withOrbs ? <div className="u-page-orbs" aria-hidden /> : null}
      <div className={cn('relative', contentClassName)}>{children}</div>
    </div>
  );
}
