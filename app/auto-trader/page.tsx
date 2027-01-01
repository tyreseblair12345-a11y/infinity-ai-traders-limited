'use client';

import { useEffect, useMemo, useState } from 'react';
import { Activity, Bot, CircleStop, ShieldCheck, Target, TrendingUp, Zap } from 'lucide-react';
import { Localize } from '@deriv-com/translations';
import { useDigitsTrading } from '@/hooks/use-digits-trading';
import { useDerivWSContext } from '@/components/custom/deriv-ws-provider';
import { Header } from '@/components/custom/header';
import { SymbolSelector } from '@/components/custom/symbol-selector';
import { TradeTypeChips } from '@/components/custom/trade-type-chips';
import { DigitStatsBar } from '@/components/digit-stats-bar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAppTranslations } from '@/components/custom/i18n-provider';
import { formatAmount } from '@/lib/locale-format';
import { getLastDigit } from '@/lib/digit-stats';
import type { TradeType } from '@/lib/types';

const tradeTypeOptions: { value: TradeType; label: string }[] = [
  { value: 'matches-differs', label: 'Matches / Differs' },
  { value: 'over-under', label: 'Over / Under' },
  { value: 'even-odd', label: 'Even / Odd' },
];

export default function AutoTraderPage() {
  const { ws, isConnected, isExhausted, auth } = useDerivWSContext();
  const trading = useDigitsTrading({
    ws,
    isConnected,
    isExhausted,
    isAuthenticated: !!auth.wsUrl,
    onAuthWSFailed: auth.logout,
  });
  const { locale } = useAppTranslations();
  const prices = trading.prices ?? [];
  const [isRunning, setIsRunning] = useState(false);
  const [sessionTicks, setSessionTicks] = useState(0);
  const [strategy, setStrategy] = useState('hot-digit');
  const [martingale, setMartingale] = useState(false);
  const [takeProfit, setTakeProfit] = useState('50');
  const [stopLoss, setStopLoss] = useState('25');

  useEffect(() => {
    if (isRunning && trading.currentTick) {
      setSessionTicks((count) => count + 1);
    }
  }, [isRunning, trading.currentTick]);

  const recentDigits = useMemo(
    () =>
      prices
        .slice(-24)
        .map((price) => getLastDigit(price, trading.pipSize)),
    [prices, trading.pipSize]
  );

  const strategyName =
    strategy === 'hot-digit' ? 'Hot digit' : strategy === 'follow-trend' ? 'Follow trend' : 'Even / odd';

  return (
    <main className="min-h-dvh bg-background">
      <Header
        authState={auth.authState}
        accounts={auth.accounts}
        activeAccount={auth.activeAccount}
        onLogin={auth.login}
        onSignUp={auth.signUp}
        onLogout={auth.logout}
        onSwitchAccount={auth.switchAccount}
        authPageHref="/login"
      />
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-4 py-5 sm:px-6 lg:py-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.16em] text-primary">
              <Bot className="h-4 w-4" />
              <Localize i18n_default_text="Auto Trader" />
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              <Localize i18n_default_text="Digit automation" />
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              <Localize i18n_default_text="Monitor the market and configure a demo strategy." />
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
            <ShieldCheck className="h-4 w-4" />
            <Localize i18n_default_text="DEMO ONLY · NO ORDERS PLACED" />
          </div>
        </div>

        {trading.error && (
          <div role="status" className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            {trading.error}
          </div>
        )}

        <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Activity className="h-4 w-4 text-primary" />
                <Localize i18n_default_text="Engine status" />
              </CardTitle>
              <span className={`inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-xs font-semibold ${isRunning ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-muted text-muted-foreground'}`}>
                <span className={`h-2 w-2 rounded-full ${isRunning ? 'bg-emerald-500 animate-pulse' : 'bg-muted-foreground/50'}`} />
                {isRunning ? 'MONITORING' : 'STOPPED'}
              </span>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid gap-3 sm:grid-cols-3">
                <StatCard label="Strategy" value={strategyName} icon={<Zap className="h-4 w-4" />} />
                <StatCard label="Market" value={trading.activeSymbol?.underlying_symbol ?? '—'} icon={<Activity className="h-4 w-4" />} />
                <StatCard label="Session ticks" value={String(sessionTicks)} icon={<TrendingUp className="h-4 w-4" />} />
              </div>
              <div className="rounded-lg border bg-muted/30 p-4">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold">
                      <Localize i18n_default_text="Tick sequence" />
                    </p>
                    <p className="text-xs text-muted-foreground">
                      <Localize i18n_default_text="Latest market digits · observation only" />
                    </p>
                  </div>
                  <span className="rounded-md border bg-background px-2 py-1 font-mono text-sm font-bold">
                    {trading.lastDigit ?? '—'}
                  </span>
                </div>
                <div className="flex min-h-9 flex-wrap gap-1.5">
                  {recentDigits.length > 0 ? recentDigits.map((digit, index) => (
                    <span
                      key={`${index}-${digit}`}
                      className={`flex h-8 w-8 items-center justify-center rounded-md font-mono text-sm font-semibold ${
                        digit === trading.selectedDigit
                          ? 'bg-amber-400 text-slate-950'
                          : digit === trading.lastDigit
                            ? 'bg-red-500 text-white'
                            : 'bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200'
                      }`}
                    >
                      {digit}
                    </span>
                  )) : <span className="text-sm text-muted-foreground">Waiting for market ticks…</span>}
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                <p className="max-w-md text-xs leading-relaxed text-muted-foreground">
                  <Localize i18n_default_text="Starting the demo engine only counts incoming ticks. It never submits, buys, or closes a contract." />
                </p>
                <Button
                  size="lg"
                  variant={isRunning ? 'destructive' : 'default'}
                  className="min-w-36"
                  onClick={() => {
                    if (isRunning) setIsRunning(false);
                    else {
                      setSessionTicks(0);
                      setIsRunning(true);
                    }
                  }}
                >
                  {isRunning ? <CircleStop className="mr-2 h-4 w-4" /> : <Bot className="mr-2 h-4 w-4" />}
                  {isRunning ? <Localize i18n_default_text="Stop" /> : <Localize i18n_default_text="Start demo" />}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="min-h-[330px]">
            <CardHeader className="pb-1">
              <CardTitle className="flex items-center gap-2 text-base">
                <Target className="h-4 w-4 text-primary" />
                <Localize i18n_default_text="Digit frequency" />
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                {trading.digitStats.totalTicks} <Localize i18n_default_text="ticks analyzed" />
              </p>
            </CardHeader>
            <CardContent className="h-[270px]">
              <DigitStatsBar
                digitStats={trading.digitStats}
                selectedDigit={trading.selectedDigit}
                onDigitSelect={trading.setSelectedDigit}
              />
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-5 lg:grid-cols-[1fr_1.2fr]">
          <Card>
            <CardHeader>
              <CardTitle className="text-base"><Localize i18n_default_text="Strategy settings" /></CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label><Localize i18n_default_text="Market" /></Label>
                <SymbolSelector
                  symbols={trading.symbols}
                  activeSymbol={trading.activeSymbol}
                  onSymbolChange={trading.selectSymbol}
                  prices={prices}
                  pipSize={trading.pipSize}
                />
              </div>
              <div className="space-y-2">
                <Label><Localize i18n_default_text="Contract type" /></Label>
                <TradeTypeChips
                  value={trading.tradeType}
                  options={tradeTypeOptions}
                  onValueChange={trading.setTradeType}
                  className="max-w-full"
                />
              </div>
              <div className="space-y-2">
                <Label><Localize i18n_default_text="Strategy" /></Label>
                <Select value={strategy} onValueChange={setStrategy}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="hot-digit">Hot digit</SelectItem>
                    <SelectItem value="follow-trend">Follow trend</SelectItem>
                    <SelectItem value="even-odd">Even / odd</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <NumberField label="Stake (demo)" value={trading.stake} onChange={trading.setStake} min="0.35" step="0.01" />
                <NumberField label="Duration (ticks)" value={String(trading.duration)} onChange={(value) => trading.setDuration(Number(value))} min="1" step="1" />
                <NumberField label="Take profit" value={takeProfit} onChange={setTakeProfit} min="0" step="1" />
                <NumberField label="Stop loss" value={stopLoss} onChange={setStopLoss} min="0" step="1" />
              </div>
              <label className="flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2.5">
                <span>
                  <span className="block text-sm font-medium"><Localize i18n_default_text="Martingale" /></span>
                  <span className="text-xs text-muted-foreground"><Localize i18n_default_text="Demo setting only" /></span>
                </span>
                <input
                  type="checkbox"
                  checked={martingale}
                  onChange={(event) => setMartingale(event.target.checked)}
                  className="h-4 w-4 accent-primary"
                />
              </label>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base"><Localize i18n_default_text="Demo session" /></CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              <SessionMetric label="Session P/L" value={formatAmount(0, locale)} color="text-emerald-600" />
              <SessionMetric label="Contracts" value="0" />
              <SessionMetric label="Wins" value="0" />
              <SessionMetric label="Losses" value="0" />
              <div className="sm:col-span-2 rounded-lg border border-sky-500/20 bg-sky-500/5 p-4 text-sm text-muted-foreground">
                <div className="mb-1 flex items-center gap-2 font-semibold text-foreground">
                  <ShieldCheck className="h-4 w-4 text-sky-600" />
                  <Localize i18n_default_text="Safe demo mode" />
                </div>
                <Localize i18n_default_text="Session results remain at zero because this version observes ticks only. No live or demo trades are sent." />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}

function StatCard({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="rounded-lg border p-3">
      <div className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
        {icon}<Localize i18n_default_text={label} />
      </div>
      <div className="truncate text-sm font-semibold">{value}</div>
    </div>
  );
}

function NumberField({
  label,
  value,
  onChange,
  min,
  step,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  min: string;
  step: string;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Input type="number" min={min} step={step} value={value} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

function SessionMetric({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="rounded-lg border bg-muted/20 p-4">
      <div className="text-xs text-muted-foreground"><Localize i18n_default_text={label} /></div>
      <div className={`mt-2 text-xl font-bold tabular-nums ${color ?? ''}`}>{value}</div>
    </div>
  );
}
