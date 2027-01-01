'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { LiveAccumulator } from '@/components/live-accumulator';
import { LiveRiseFall } from '@/components/live-rise-fall';
import {
  normalizeAppConfig,
  type AccumulatorsAppConfig,
} from '@/lib/accumulator-app-config';

function ChartsPageContent() {
  const searchParams = useSearchParams();
  const mode = searchParams.get('mode') === 'accumulator' ? 'accumulator' : 'chart';
  const [config, setConfig] = useState<AccumulatorsAppConfig | null | undefined>(undefined);

  useEffect(() => {
    if (mode !== 'accumulator') return;

    let cancelled = false;
    const base = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
    fetch(`${base}/accumulator-app-config.json`)
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (!cancelled) setConfig(data ? normalizeAppConfig(data) : null);
      })
      .catch(() => {
        if (!cancelled) setConfig(null);
      });
    return () => {
      cancelled = true;
    };
  }, [mode]);

  if (mode === 'accumulator') {
    return config === undefined ? (
      <div className="min-h-dvh bg-background" />
    ) : (
      <LiveAccumulator appConfig={config ?? undefined} />
    );
  }

  return <LiveRiseFall />;
}

export default function ChartsPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-background" />}>
      <ChartsPageContent />
    </Suspense>
  );
}
