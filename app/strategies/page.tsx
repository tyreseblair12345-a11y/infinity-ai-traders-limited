'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Clock3,
  RefreshCw,
  Target,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type { DerivWS, ActiveSymbol } from '@deriv/core';
import { Localize } from '@deriv-com/translations';
import { useDerivWSContext } from '@/components/custom/deriv-ws-provider';
import { Header } from '@/components/custom/header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useDigitsTrading } from '@/hooks/use-digits-trading';
import { formatPercent } from '@/lib/locale-format';
import { getLastDigit, pipSizeFromPip } from '@/lib/digit-stats';
import { cn } from '@/lib/utils';
import { useAppTranslations } from '@/components/custom/i18n-provider';

type ScanView =
  | 'strategy-matrix'
  | 'matches-differs'
  | 'even-odd'
  | 'chart-scan'
  | 'infinity-scan';
type TradeSide = 'all' | 'buy' | 'sell';
type DirectionFilter = 'all' | 'up' | 'down';

interface Candle {
  epoch: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

interface CandleResponse {
  candles?: Candle[];
  error?: { message?: string; code?: string };
}

interface TickHistoryResponse {
  history?: { prices?: Array<number | string> };
  error?: { message?: string; code?: string };
}

interface MarketSignal {
  symbol: ActiveSymbol;
  direction: 'up' | 'down';
  confidence: number;
  score: number;
  reason: string;
  updatedAt: number;
}

const VIEWS: { value: ScanView; label: string }[] = [
  { value: 'strategy-matrix', label: 'Strategy Matrix' },
  { value: 'matches-differs', label: 'Matches / Differs analyzer' },
  { value: 'even-odd', label: 'Even / Odd signal' },
  { value: 'chart-scan', label: 'Chart Scan' },
  { value: 'infinity-scan', label: 'Infinity Scan' },
];

function average(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function ema(values: number[], period: number): number {
  const smoothing = 2 / (period + 1);
  return values.slice(1).reduce(
    (current, value) => value * smoothing + current * (1 - smoothing),
    values[0]
  );
}

function rsi(closes: number[], period = 14): number {
  const recent = closes.slice(-period - 1);
  const changes = recent.slice(1).map((close, index) => close - recent[index]);
  const gains = changes.map((change) => Math.max(change, 0));
  const losses = changes.map((change) => Math.max(-change, 0));
  const averageGain = average(gains);
  const averageLoss = average(losses);
  if (averageLoss === 0) return 100;
  if (averageGain === 0) return 0;
  const relativeStrength = averageGain / averageLoss;
  return 100 - 100 / (1 + relativeStrength);
}

function analyzeCandles(symbol: ActiveSymbol, candles: Candle[], view: ScanView): MarketSignal {
  const closes = candles.map((candle) => candle.close);
  const recent = candles.slice(-3);
  const shortEma = ema(closes.slice(-30), 9);
  const longEma = ema(closes.slice(-30), 21);
  const currentRsi = rsi(closes);
  const upCandles = recent.filter((candle) => candle.close > candle.open).length;
  const downCandles = recent.filter((candle) => candle.close < candle.open).length;
  const prior = candles.slice(-11, -1);
  const last = candles[candles.length - 1];
  const breaksHigh = prior.length > 0 && last.close > Math.max(...prior.map((candle) => candle.high));
  const breaksLow = prior.length > 0 && last.close < Math.min(...prior.map((candle) => candle.low));

  let upScore = shortEma > longEma ? 35 : 0;
  let downScore = shortEma < longEma ? 35 : 0;
  if (currentRsi >= 52 && currentRsi <= 70) upScore += 20;
  else if (currentRsi > 70) downScore += 8;
  else if (currentRsi <= 48 && currentRsi >= 30) downScore += 20;
  else if (currentRsi < 30) upScore += 8;
  if (upCandles >= 2) upScore += 25;
  if (downCandles >= 2) downScore += 25;
  if (breaksHigh) upScore += 20;
  if (breaksLow) downScore += 20;
  if (view === 'infinity-scan') {
    upScore += upCandles === 3 ? 5 : 0;
    downScore += downCandles === 3 ? 5 : 0;
  }

  const direction = upScore >= downScore ? 'up' : 'down';
  const score = Math.max(upScore, downScore);
  const clauses = [
    shortEma > longEma ? 'EMA trend up' : 'EMA trend down',
    `RSI ${Math.round(currentRsi)}`,
    upCandles >= 2 ? `${upCandles} rising candles` : downCandles >= 2 ? `${downCandles} falling candles` : 'mixed candles',
    breaksHigh ? 'resistance break' : breaksLow ? 'support break' : '',
  ].filter(Boolean);

  return {
    symbol,
    direction,
    score,
    confidence: Math.min(96, Math.max(50, Math.round(50 + score * 0.45))),
    reason: clauses.join(' · '),
    updatedAt: Date.now(),
  };
}

function analyzeDigits(symbol: ActiveSymbol, pricesInput: Array<number | string>, view: ScanView): MarketSignal {
  const prices = pricesInput.map(Number).filter(Number.isFinite);
  if (prices.length < 30) throw new Error('Not enough tick history to analyze this market');
  const pipSize = pipSizeFromPip(symbol.pip_size);
  const counts = new Array<number>(10).fill(0);
  let even = 0;
  for (const price of prices) {
    const digit = getLastDigit(price, pipSize);
    counts[digit] += 1;
    if (digit % 2 === 0) even += 1;
  }

  if (view === 'even-odd') {
    const evenPercent = (even / prices.length) * 100;
    const direction = evenPercent >= 50 ? 'up' : 'down';
    const imbalance = Math.abs(evenPercent - 50);
    const confidence = Math.min(95, Math.round(50 + imbalance * 2.5));
    return {
      symbol,
      direction,
      score: Math.round(imbalance * 2),
      confidence,
      reason: `${direction === 'up' ? 'Even' : 'Odd'} digits ${Math.round(Math.max(evenPercent, 100 - evenPercent))}% · ${prices.length} recent ticks`,
      updatedAt: Date.now(),
    };
  }

  const hottest = counts.indexOf(Math.max(...counts));
  const coldest = counts.indexOf(Math.min(...counts));
  const hotPercent = (counts[hottest] / prices.length) * 100;
  const coldPercent = (counts[coldest] / prices.length) * 100;
  const isMatchesScan = view === 'matches-differs';
  const direction = isMatchesScan ? 'up' : 'down';
  const confidence = Math.min(
    95,
    Math.round(50 + Math.abs((isMatchesScan ? hotPercent : coldPercent) - 10) * 2.5)
  );
  return {
    symbol,
    direction,
    score: Math.max(0, confidence - 50),
    confidence,
    reason: `${isMatchesScan ? `Digit ${hottest} most frequent (${hotPercent.toFixed(1)}%)` : `Digit ${coldest} least frequent (${coldPercent.toFixed(1)}%)`} · ${prices.length} recent ticks`,
    updatedAt: Date.now(),
  };
}

async function scanSymbol(ws: DerivWS, symbol: ActiveSymbol, view: ScanView): Promise<MarketSignal> {
  if (view === 'matches-differs' || view === 'even-odd') {
    const response = await ws.send<TickHistoryResponse>({
      ticks_history: symbol.underlying_symbol,
      end: 'latest',
      count: 100,
      style: 'ticks',
    });
    if (response.error) {
      throw new Error(response.error.message ?? response.error.code ?? 'Tick history request failed');
    }
    const prices = response.history?.prices ?? [];
    return analyzeDigits(symbol, prices, view);
  }

  const response = await ws.send<CandleResponse>({
    ticks_history: symbol.underlying_symbol,
    end: 'latest',
    count: 80,
    style: 'candles',
    granularity: view === 'infinity-scan' ? 300 : 60,
  });
  if (response.error) {
    throw new Error(response.error.message ?? response.error.code ?? 'Market data request failed');
  }
  const candles = response.candles ?? [];
  if (candles.length < 21) throw new Error('Not enough candle history to scan this market');
  return analyzeCandles(symbol, candles, view);
}

async function scanMarkets(
  ws: DerivWS,
  symbols: ActiveSymbol[],
  view: ScanView,
  onProgress: (done: number, total: number) => void
): Promise<{ signals: MarketSignal[]; failed: number }> {
  const available = symbols.filter((symbol) => symbol.exchange_is_open && !symbol.is_trading_suspended);
  const found: MarketSignal[] = [];
  let failed = 0;

  for (let index = 0; index < available.length; index += 5) {
    const batch = available.slice(index, index + 5);
    const results = await Promise.allSettled(batch.map((symbol) => scanSymbol(ws, symbol, view)));
    for (const result of results) {
      if (result.status === 'fulfilled') found.push(result.value);
      else failed += 1;
    }
    onProgress(Math.min(index + batch.length, available.length), available.length);
  }
  return { signals: found.sort((a, b) => b.score - a.score), failed };
}

export default function StrategiesPage() {
  const { ws, isConnected, isExhausted, auth } = useDerivWSContext();
  const trading = useDigitsTrading({
    ws,
    isConnected,
    isExhausted,
    isAuthenticated: !!auth.wsUrl,
    onAuthWSFailed: auth.logout,
  });
  const symbols = trading.symbols;
  const { localize } = useAppTranslations();
  const [view, setView] = useState<ScanView>('chart-scan');
  const [direction, setDirection] = useState<DirectionFilter>('all');
  const [side, setSide] = useState<TradeSide>('all');
  const [family, setFamily] = useState<'buy-sell' | 'digit-families'>('buy-sell');
  const [multiplier, setMultiplier] = useState('multiplier');
  const [signals, setSignals] = useState<MarketSignal[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [failedMarkets, setFailedMarkets] = useState(0);
  const [scanProgress, setScanProgress] = useState({ done: 0, total: 0 });
  const started = useRef(false);

  const runScan = useCallback(async () => {
    if (!ws || !isConnected || isScanning || symbols.length === 0) return;
    setIsScanning(true);
    setScanError(null);
    setScanProgress({ done: 0, total: symbols.length });
    try {
      const result = await scanMarkets(ws, symbols, view, (done, total) => {
        setScanProgress({ done, total });
      });
      setSignals(result.signals);
      setFailedMarkets(result.failed);
    } catch (error) {
      setScanError(error instanceof Error ? error.message : 'Market scan failed. Please try again.');
    } finally {
      setIsScanning(false);
    }
  }, [ws, isConnected, isScanning, symbols, view]);

  useEffect(() => {
    if (isConnected && symbols.length && !started.current) {
      started.current = true;
      void runScan();
    }
  }, [isConnected, symbols.length, runScan]);

  const filteredSignals = useMemo(
    () =>
      signals.filter((signal) => {
        if (direction !== 'all' && signal.direction !== direction) return false;
        if (side === 'buy' && signal.direction !== 'up') return false;
        if (side === 'sell' && signal.direction !== 'down') return false;
        return true;
      }),
    [signals, direction, side]
  );

  const viewLabel = VIEWS.find((option) => option.value === view)?.label ?? 'Chart Scan';

  return (
    <main className="min-h-dvh bg-[radial-gradient(#64748b44_1px,transparent_1px),linear-gradient(120deg,#f3dafa,#fbf8ff_53%,#f4e4de)] bg-[length:48px_48px,auto] text-slate-950">
      <Header
        authState={auth.authState}
        accounts={auth.accounts}
        activeAccount={auth.activeAccount}
        onLogin={auth.login}
        onSignUp={auth.signUp}
        onLogout={auth.logout}
        onSwitchAccount={auth.switchAccount}
        authPageHref="/login"
        activeNavItem="Strategies"
      />

      <div className="mx-auto flex w-full max-w-[1900px] flex-col gap-3 px-3 py-4 sm:px-5 lg:px-6">
        <header className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-emerald-600/40 bg-emerald-500/10 text-emerald-800">
            <Target className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl"><Localize i18n_default_text="Strategy Matrix" /></h1>
            <p className="mt-1 text-sm text-slate-600 sm:text-base">
              <Localize i18n_default_text="Scan live markets, rank strategy signals, and review the indicators behind each result." />
            </p>
            <p className="mt-1 text-xs text-slate-500">
              <Localize i18n_default_text="Signal strength is a technical indicator score, not a probability or trade recommendation." />
            </p>
          </div>
          <div className="ml-auto hidden h-20 w-20 items-center justify-center rounded-full border-[3px] border-sky-400 bg-blue-100/80 text-center text-xs font-black leading-4 text-blue-800 shadow-[0_0_24px_rgba(37,99,235,0.3)] lg:flex">
            <span>AI<br /><span className="text-base">GEN</span></span>
          </div>
        </header>

        <Card className="border-orange-300 bg-blue-50/70 shadow-sm">
          <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4 sm:px-5">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">
              <Localize i18n_default_text="Choose a view" />
            </span>
            <Select value={view} onValueChange={(value) => setView(value as ScanView)}>
              <SelectTrigger className="w-full border-emerald-500/50 bg-white/80 sm:w-[320px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {VIEWS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>{localize(option.label)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        <div className="grid grid-cols-2 gap-2 rounded-full border border-violet-200 bg-violet-100/70 p-1">
          <button
            onClick={() => setFamily('buy-sell')}
            className={cn('rounded-full px-3 py-2 text-xs font-bold uppercase tracking-widest', family === 'buy-sell' ? 'bg-blue-100 text-slate-900 ring-1 ring-blue-400' : 'text-slate-600')}
          >
            <Localize i18n_default_text="Buy / Sell" />
          </button>
          <button
            onClick={() => setFamily('digit-families')}
            className={cn('rounded-full px-3 py-2 text-xs font-bold uppercase tracking-widest', family === 'digit-families' ? 'bg-blue-100 text-slate-900 ring-1 ring-blue-400' : 'text-slate-600')}
          >
            <Localize i18n_default_text="Digit families" />
          </button>
        </div>

        <Select value={multiplier} onValueChange={setMultiplier}>
          <SelectTrigger className="h-12 bg-blue-50/80 text-left">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="multiplier">Multiplier</SelectItem>
            <SelectItem value="rise-fall">Rise / Fall</SelectItem>
            <SelectItem value="digits">Digits</SelectItem>
          </SelectContent>
        </Select>

        <div className="grid grid-cols-2 gap-2 rounded-full border border-emerald-400/60 bg-emerald-100/60 p-1">
          <FilterButton selected={direction === 'up'} onClick={() => setDirection(direction === 'up' ? 'all' : 'up')} icon={<TrendingUp className="h-4 w-4" />} label="Up" />
          <FilterButton selected={direction === 'down'} onClick={() => setDirection(direction === 'down' ? 'all' : 'down')} icon={<TrendingDown className="h-4 w-4" />} label="Down" />
        </div>

        <div className="grid grid-cols-3 gap-2 rounded-full border border-violet-200 bg-violet-100/60 p-1">
          {(['all', 'buy', 'sell'] as const).map((filter) => (
            <button
              key={filter}
              onClick={() => setSide(filter)}
              className={cn('rounded-full px-3 py-2 text-xs font-bold uppercase tracking-widest', side === filter ? 'bg-blue-100 text-slate-900 ring-1 ring-blue-400' : 'text-slate-600')}
            >
              <Localize i18n_default_text={filter === 'all' ? 'All' : filter === 'buy' ? 'Buy' : 'Sell'} />
            </button>
          ))}
        </div>

        <Button
          onClick={() => void runScan()}
          disabled={!isConnected || isScanning || symbols.length === 0}
          variant="outline"
          className="h-12 border-blue-300 bg-white/50 font-bold uppercase tracking-[0.18em] text-slate-800"
        >
          <RefreshCw className={cn('mr-2 h-4 w-4', isScanning && 'animate-spin')} />
          {isScanning
            ? `${localize('Scanning markets')} ${scanProgress.done}/${scanProgress.total}`
            : <Localize i18n_default_text="Re-scan signals" />}
        </Button>

        <div className="flex items-center justify-between text-xs uppercase tracking-widest text-blue-800">
          <span><Localize i18n_default_text="Signals ranked" /> · {viewLabel}</span>
          <span className="flex items-center gap-1.5">
            <Clock3 className="h-3.5 w-3.5" />
            {signals.length ? new Date(signals[0].updatedAt).toLocaleTimeString() : '—'}
          </span>
        </div>

        {!isConnected && (
          <div role="status" className="rounded-xl border border-amber-300 bg-amber-50/90 p-4 text-sm text-amber-900">
            <Localize i18n_default_text="Waiting for the market data connection. Signals require live candle history." />
          </div>
        )}
        {scanError && (
          <div role="alert" className="rounded-xl border border-rose-300 bg-rose-50/90 p-4 text-sm text-rose-900">
            {scanError}
          </div>
        )}
        {!isScanning && !scanError && failedMarkets > 0 && (
          <p role="status" className="text-xs text-slate-600">
            {failedMarkets} <Localize i18n_default_text="markets did not return enough history and were skipped." />
          </p>
        )}
        {!isScanning && isConnected && signals.length === 0 && !scanError && (
          <Card className="border-blue-200 bg-white/60">
            <CardContent className="flex items-center gap-3 p-5 text-sm text-slate-600">
              <Activity className="h-5 w-5 shrink-0 text-blue-700" />
              <Localize i18n_default_text="No scan results yet. Re-scan signals to analyze currently open markets." />
            </CardContent>
          </Card>
        )}

        <div className="flex flex-col gap-2">
          {filteredSignals.map((signal) => (
            <SignalCard key={signal.symbol.underlying_symbol} signal={signal} family={family} />
          ))}
        </div>

        {signals.length > 0 && filteredSignals.length === 0 && (
          <Card className="border-blue-200 bg-white/60">
            <CardContent className="p-5 text-center text-sm text-slate-600">
              <Localize i18n_default_text="No signals match these filters." />
            </CardContent>
          </Card>
        )}

        <div className="flex justify-end pt-2">
          <Button variant="outline" asChild className="rounded-full bg-white/70">
            <Link href="/digits"><ArrowLeft className="mr-2 h-4 w-4" /><Localize i18n_default_text="Return" /></Link>
          </Button>
        </div>
      </div>
    </main>
  );
}

function FilterButton({
  selected,
  onClick,
  icon,
  label,
}: {
  selected: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex items-center justify-center gap-2 rounded-full px-3 py-2 text-xs font-bold uppercase tracking-widest',
        selected ? 'bg-emerald-100 text-emerald-900 ring-1 ring-emerald-500' : 'text-slate-600'
      )}
    >
      {icon}<Localize i18n_default_text={label} />
    </button>
  );
}

function SignalCard({ signal, family }: { signal: MarketSignal; family: 'buy-sell' | 'digit-families' }) {
  const isUp = signal.direction === 'up';
  return (
    <Card className={cn('border p-0 shadow-sm', isUp ? 'border-emerald-400 bg-emerald-100/55' : 'border-blue-300 bg-blue-100/55')}>
      <CardContent className="flex items-center gap-3 p-3 sm:px-4 sm:py-4">
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-bold sm:text-xl">{signal.symbol.underlying_symbol_name}</h2>
          <p className="mt-1 line-clamp-2 text-xs text-slate-600 sm:text-sm">{signal.reason}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <div className="text-right">
            <div className="rounded-md bg-blue-200/80 px-2 py-1 text-xs font-bold sm:text-sm">
              {isUp ? <Localize i18n_default_text="UP" /> : <Localize i18n_default_text="DOWN" />} {formatPercent(signal.confidence, 1, 'en')}
            </div>
            {family === 'buy-sell' ? (
              <div className={cn('mt-1 rounded-md px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-white', isUp ? 'bg-emerald-900' : 'bg-rose-900')}>
                {isUp ? <ArrowUp className="mr-1 inline h-3 w-3" /> : <ArrowDown className="mr-1 inline h-3 w-3" />}
                {isUp ? <Localize i18n_default_text="Buy signal" /> : <Localize i18n_default_text="Sell signal" />}
              </div>
            ) : (
              <div className="mt-1 rounded-md bg-violet-200 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-violet-900">
                <Localize i18n_default_text="Digit family scan" />
              </div>
            )}
          </div>
          <span className={cn('flex h-10 w-10 items-center justify-center rounded-full text-white', isUp ? 'bg-emerald-900' : 'bg-rose-900')}>
            {isUp ? <ArrowUp className="h-5 w-5" /> : <ArrowDown className="h-5 w-5" />}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
