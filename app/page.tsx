import Link from 'next/link';
import { Activity, ArrowRight, TrendingUp } from 'lucide-react';

const tradingApps = [
  {
    href: '/digits',
    title: 'Digits Trading',
    description: 'Trade Matches/Differs, Over/Under, and Even/Odd contracts with live digit statistics.',
    icon: Activity,
  },
  {
    href: '/accumulator',
    title: 'Accumulator Trading',
    description: 'Trade accumulator contracts with live charts, configurable growth rates, and take-profit controls.',
    icon: TrendingUp,
  },
];

export default function HomePage() {
  return (
    <main className="flex min-h-dvh w-full items-center justify-center px-5 py-12">
      <section className="w-full max-w-4xl">
        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-primary">
          Infinity AI Traders
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Choose your trading app
        </h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Your trading tools are together in one place. Select an app to continue.
        </p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {tradingApps.map(({ href, title, description, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="group rounded-2xl border border-border bg-card p-6 transition-colors hover:border-primary/50 hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Icon aria-hidden="true" className="h-5 w-5" />
              </div>
              <h2 className="mt-5 text-xl font-semibold text-card-foreground">{title}</h2>
              <p className="mt-2 min-h-12 text-sm leading-6 text-muted-foreground">{description}</p>
              <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary">
                Open app
                <ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
