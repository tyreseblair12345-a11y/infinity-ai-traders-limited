import Link from 'next/link';
import { Localize } from '@deriv-com/translations';
import { cn } from '@/lib/utils';

export function ChartModeSwitch({ activeMode }: { activeMode: 'accumulator' | 'chart' }) {
  return (
    <div className="flex w-full items-center justify-between gap-4 px-4 py-3 sm:px-6">
      <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
        {activeMode === 'chart' ? (
          <Localize i18n_default_text="Chart" />
        ) : (
          <Localize i18n_default_text="Accumulator" />
        )}
      </h2>
      <nav
        aria-label="Chart mode"
        className="inline-flex shrink-0 items-center rounded-full border border-border bg-muted/70 p-1"
      >
        <ModeLink href="/charts?mode=accumulator" active={activeMode === 'accumulator'}>
          <Localize i18n_default_text="Accumulator" />
        </ModeLink>
        <ModeLink href="/charts" active={activeMode === 'chart'}>
          <Localize i18n_default_text="Chart" />
        </ModeLink>
      </nav>
    </div>
  );
}

function ModeLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'rounded-full px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors sm:px-5 sm:text-sm',
        active
          ? 'bg-emerald-700 text-white shadow-sm hover:bg-emerald-800'
          : 'text-muted-foreground hover:bg-background hover:text-foreground'
      )}
    >
      {children}
    </Link>
  );
}
