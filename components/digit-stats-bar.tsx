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
  const minPct = Math.min(...digitStats.percentages);

  return (
    <div className="h-full flex flex-col min-h-0 px-1">
      <div className="flex-1 flex items-center min-h-0 py-1 sm:py-2">
        <div className="grid grid-cols-5 gap-x-2 gap-y-3 sm:gap-x-5 sm:gap-y-4 place-items-center w-full">
        {digitStats.percentages.map((pct, digit) => {
          const isSelected = digit === selectedDigit;
          const isHighest = digitStats.totalTicks > 0 && pct === maxPct;
          const isLowest = digitStats.totalTicks > 0 && pct === minPct;
          const ringColor = isLowest
            ? '#ef5a67'
            : isHighest
              ? '#fb7185'
              : isSelected
                ? '#7a86ff'
                : '#35c9a2';

          return (
            <div key={digit} className="flex flex-col items-center gap-1.5">
              <Button
                variant={isSelected ? 'default' : 'outline'}
                onClick={() => onDigitSelect(digit)}
                className={cn(
                  'relative h-[78px] w-[78px] sm:h-[92px] sm:w-[92px] rounded-full text-xl sm:text-3xl font-bold p-0 shadow-[0_8px_20px_rgba(15,23,42,0.08)]',
                  !isSelected && 'border border-slate-200 bg-white text-slate-950'
                )}
                style={{
                  background:
                    `radial-gradient(circle at center, white 68%, transparent 69%), ` +
                    `conic-gradient(${ringColor} 0 ${Math.max(pct, 8)}%, #e6edf3 ${Math.max(pct, 8)}% 100%)`,
                }}
              >
                {digit}
              </Button>
              <span
                className={cn(
                  'text-[11px] font-mono',
                  isHighest && 'text-green-500 font-semibold',
                  isLowest && 'text-red-500 font-semibold',
                  !isHighest && !isLowest && 'text-muted-foreground'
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
