'use client';

import { Localize } from '@deriv-com/translations';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { formatPercent } from '@/lib/locale-format';
import { useAppTranslations } from '@/components/custom/i18n-provider';
import type { DigitStats } from '../lib/types';

interface DigitStatsBarProps {
  digitStats: DigitStats;
  selectedDigit: number;
  onDigitSelect: (digit: number) => void;
}

export function DigitStatsBar({
  digitStats,
  selectedDigit,
  onDigitSelect,
}: DigitStatsBarProps) {
  const { locale } = useAppTranslations();
  const maxPct = Math.max(...digitStats.percentages);

  return (
    <div className="h-full flex flex-col min-h-0 px-1">
      <div className="flex-1 flex items-center min-h-0 py-1 sm:py-2">
        <div className="mx-auto grid w-full max-w-[920px] grid-cols-5 place-items-center gap-x-2 gap-y-3 sm:gap-x-5 sm:gap-y-4">
          {digitStats.percentages.map((pct, digit) => {
            const isSelected = digit === selectedDigit;
            const isHot = digitStats.totalTicks > 0 && pct === maxPct;
            const ringColor = isSelected ? '#e4a11b' : isHot ? '#ef4444' : '#38bdf8';
            const ringProgress = Math.min(72, Math.max(pct * 3.5, 18));

            return (
              <div key={digit} className="flex flex-col items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  aria-label={`Digit ${digit}, ${formatPercent(pct, 1, locale)}${isHot ? ', hottest' : ''}${isSelected ? ', selected' : ''}`}
                  aria-pressed={isSelected}
                  onClick={() => onDigitSelect(digit)}
                  className="relative h-[78px] w-[78px] rounded-full border-0 p-0 text-xl font-bold text-slate-950 shadow-[0_8px_20px_rgba(15,23,42,0.08)] hover:brightness-[0.98] sm:h-[92px] sm:w-[92px] sm:text-3xl lg:h-[128px] lg:w-[128px] lg:text-4xl"
                  style={{
                    background:
                      `radial-gradient(circle at center, #fff 68%, transparent 69%), ` +
                      `conic-gradient(${ringColor} 0 ${ringProgress}%, #dbeafe ${ringProgress}% 100%)`,
                  }}
                >
                  {digit}
                </Button>
                <span
                  className={cn(
                    'text-[11px] font-mono lg:text-sm',
                    isSelected ? 'font-semibold text-amber-700' : isHot ? 'font-semibold text-red-600' : 'text-sky-800'
                  )}
                >
                  {formatPercent(pct, 1, locale)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
