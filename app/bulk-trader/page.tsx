'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowLeft,
  Download,
  History,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Localize } from '@deriv-com/translations';
import { useDigitsTrading } from '@/hooks/use-digits-trading';
import { useDerivWSContext } from '@/components/custom/deriv-ws-provider';
import { Header } from '@/components/custom/header';
import { SymbolSelector } from '@/components/custom/symbol-selector';
import { TradeTypeChips } from '@/components/custom/trade-type-chips';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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
import { formatAmount, formatPercent } from '@/lib/locale-format';
import { getLastDigit } from '@/lib/digit-stats';
import type { ContractMode, TradeType } from '@/lib/types';

type JournalTab = 'summary' | 'transactions' | 'journal';

const tradeTypeModes: Record<TradeType, { first: ContractMode; second: ContractMode }> = {
  'matches-differs': { first: 'DIGITMATCH', second: 'DIGITDIFF' },
  'over-under': { first: 'DIGITOVER', second: 'DIGITUNDER' },
  'even-odd': { first: 'DIGITEVEN', second: 'DIGITODD' },
};

export default function BulkTraderPage() {
  const { ws, isConnected, isExhausted, auth } = useDerivWSContext();
  const trading = useDigitsTrading({
    ws,
    isConnected,
    isExhausted,
    isAuthenticated: !!auth.wsUrl,
    onAuthWSFailed: auth.logout,
  });
  const { localize, locale } = useAppTranslations();
  const prices = trading.prices ?? [];
  const [activeTab, setActiveTab] = useState<JournalTab>('transactions');
  const [strategy, setStrategy] = useState('gen-1');
  const [tickLimit, setTickLimit] = useState('1000');
  const [duration, setDuration] = useState('1');
  const [stake, setStake] = useState('0.35');
  const [tradeCount, setTradeCount] = useState('5');
  const [takeProfit, setTakeProfit] = useState('30');
  const [stopLoss, setStopLoss] = useState('70');
  const [journalCleared, setJournalCleared] = useState(false);

  useEffect(() => {
    trading.setTradeType('over-under');
    trading.setSelectedDigit(7);
    trading.setStake(stake);
    // The reference opens with the Over/Under batch controls selected.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const recentDigits = useMemo(
    () => prices.slice(-10).map((price) => getLastDigit(price, trading.pipSize)),
    [prices, trading.pipSize]
  );

  const tradeTypeOptions = [
    { value: 'matches-differs' as const, label: localize('Matches / Differs') },
    { value: 'over-under' as const, label: localize('Over / Under') },
    { value: 'even-odd' as const, label: localize('Even / Odd') },
  ];
  const modes = tradeTypeModes[trading.tradeType];
  const firstSelected = trading.contractMode === modes.first;
  const isOverUnder = trading.tradeType === 'over-under';
  const proposalPayout =
    trading.proposal && Number.isFinite(trading.proposal.payout)
      ? formatAmount(trading.proposal.payout, locale)
      : '—';
  const selectedReturnPercent =
    trading.proposal && Number(trading.stake) > 0
      ? ((trading.proposal.payout / Number(trading.stake)) - 1) * 100
      : null;

  const selectMode = (mode: ContractMode) => {
    trading.setContractMode(mode);
    if (trading.tradeType !== 'even-odd') trading.setSelectedDigit(7);
  };

  const actionLabels = isOverUnder
    ? [`Over ${trading.selectedDigit}`, `Under ${trading.selectedDigit}`]
    : trading.tradeType === 'matches-differs'
      ? [`Matches ${trading.selectedDigit}`, `Differs ${trading.selectedDigit}`]
      : ['Even', 'Odd'];

  return (
    <main className="min-h-dvh bg-[radial-gradient(#64748b44_1px,transparent_1px),linear-gradient(120deg,#eee5ff,#f8faff_55%,#dce9ff)] bg-[length:48px_48px,auto] text-slate-900">
      <Header
        authState={auth.authState}
        accounts={auth.accounts}
        activeAccount={auth.activeAccount}
        onLogin={auth.login}
        onSignUp={auth.signUp}
        onLogout={auth.logout}
        onSwitchAccount={auth.switchAccount}
        authPageHref="/login"
        activeNavItem="Bulk Trader"
      />

      <div className="mx-auto flex w-full max-w-[1900px] flex-col gap-3 px-3 py-3 sm:px-5 lg:px-6">
        <div className="flex justify-end gap-2">
          <Button variant="outline" size="sm" asChild className="rounded-full bg-white/80 uppercase tracking-widest">
            <Link href="/digits">
              <ArrowLeft className="mr-2 h-4 w-4" />
              <Localize i18n_default_text="Return" />
            </Link>
          </Button>
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-600/40 bg-emerald-500/10 px-3 text-xs font-bold uppercase tracking-widest text-emerald-800">
            <span className={`h-2 w-2 rounded-full ${trading.isConnected ? 'bg-emerald-600' : 'bg-slate-400'}`} />
            {trading.isConnected ? <Localize i18n_default_text="Live" /> : <Localize i18n_default_text="Offline" />}
          </span>
        </div>

        <div className="grid gap-3 xl:grid-cols-[minmax(0,3fr)_minmax(320px,0.95fr)]">
          <div className="flex min-w-0 flex-col gap-3">
            <div className="grid gap-3 sm:grid-cols-[minmax(220px,360px)_minmax(280px,1fr)]">
              <div className="rounded-2xl border border-blue-300 bg-white/75 px-4 py-2 shadow-sm">
                <Label className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">
                  <Localize i18n_default_text="Market" />
                </Label>
                <SymbolSelector
                  symbols={trading.symbols}
                  activeSymbol={trading.activeSymbol}
                  onSymbolChange={trading.selectSymbol}
                  prices={prices}
                  pipSize={trading.pipSize}
                />
              </div>
              <div className="rounded-2xl border border-blue-300 bg-white/75 px-4 py-2 shadow-sm">
                <Label className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">
                  <Localize i18n_default_text="Trade type" />
                </Label>
                <TradeTypeChips
                  value={trading.tradeType}
                  options={tradeTypeOptions}
                  onValueChange={trading.setTradeType}
                  className="mt-1"
                  backdrop="card"
                />
              </div>
            </div>

            <Card className="relative overflow-visible border-blue-200 bg-white/55 shadow-sm">
              <CardContent className="p-4">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">
                    <Localize i18n_default_text="Contract type" />
                  </p>
                  <span className="text-sm font-semibold text-emerald-800">
                    {firstSelected
                      ? localize(trading.tradeType === 'over-under' ? 'Over' : trading.tradeType === 'matches-differs' ? 'Matches' : 'Even')
                      : localize(trading.tradeType === 'over-under' ? 'Under' : trading.tradeType === 'matches-differs' ? 'Differs' : 'Odd')}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="outline"
                    onClick={() => selectMode(modes.first)}
                    className={`h-12 rounded-full border-2 font-semibold ${firstSelected ? 'border-blue-500 bg-blue-100 text-slate-900' : 'border-slate-700 bg-white/40 text-slate-600'}`}
                  >
                    {localize(trading.tradeType === 'over-under' ? 'Over' : trading.tradeType === 'matches-differs' ? 'Matches' : 'Even')}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => selectMode(modes.second)}
                    className={`h-12 rounded-full border-2 font-semibold ${!firstSelected ? 'border-blue-500 bg-blue-100 text-slate-900' : 'border-slate-700 bg-white/40 text-slate-600'}`}
                  >
                    {localize(trading.tradeType === 'over-under' ? 'Under' : trading.tradeType === 'matches-differs' ? 'Differs' : 'Odd')}
                  </Button>
                </div>
                <div className="pointer-events-none absolute left-1/2 top-0 hidden -translate-x-1/2 -translate-y-1/2 sm:flex">
                  <div className="flex h-[88px] w-[88px] flex-col items-center justify-center rounded-full border-[3px] border-blue-500 bg-blue-100/95 text-center text-[10px] font-black leading-4 text-blue-800 shadow-[0_0_22px_rgba(37,99,235,0.3)]">
                    <Sparkles className="mb-1 h-4 w-4" />
                    AI
                    <span className="text-sm">GEN</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 bg-blue-50/80 shadow-sm">
              <CardContent className="p-4 sm:p-5">
                <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">
                      <Localize i18n_default_text="Live ring" />
                    </p>
                    <div className="mt-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-red-500" /><Localize i18n_default_text="Hot" /></span>
                      <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-500" /><Localize i18n_default_text="Selected" /></span>
                      <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-sky-500" /><Localize i18n_default_text="Neutral" /></span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-end gap-2">
                    <div className="w-28">
                      <Label htmlFor="bulk-tick-limit" className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                        <Localize i18n_default_text="Number of ticks" />
                      </Label>
                      <Input
                        id="bulk-tick-limit"
                        type="number"
                        min="1"
                        value={tickLimit}
                        onChange={(event) => setTickLimit(event.target.value)}
                        className="mt-1 h-10 border-blue-400 bg-blue-100/80 font-mono"
                      />
                    </div>
                    <div className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2">
                      <p className="text-[9px] font-bold uppercase tracking-widest"><Localize i18n_default_text="Session P/L" /></p>
                      <p className="font-mono font-bold text-rose-700">{formatAmount(0, locale)}</p>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-5 gap-x-2 gap-y-5 sm:gap-x-4 sm:gap-y-7">
                  {trading.digitStats.percentages.map((percentage, digit) => {
                    const max = Math.max(...trading.digitStats.percentages);
                    const isHot = trading.digitStats.totalTicks > 0 && percentage === max;
                    const isSelected = digit === trading.selectedDigit;
                    const isCurrent = digit === trading.lastDigit;
                    const ringColor = isSelected ? '#e4a11b' : isHot ? '#ef4444' : '#38bdf8';
                    const progress = Math.min(74, Math.max(percentage * 3.5, 16));
                    return (
                      <button
                        key={digit}
                        type="button"
                        onClick={() => trading.setSelectedDigit(digit)}
                        aria-label={`Digit ${digit}, ${formatPercent(percentage, 1, locale)}${isHot ? ', hottest' : ''}${isSelected ? ', selected' : ''}`}
                        aria-pressed={isSelected}
                        className="group flex min-w-0 flex-col items-center gap-1.5"
                      >
                        <span
                          className="relative flex h-[clamp(58px,7vw,116px)] w-[clamp(58px,7vw,116px)] items-center justify-center rounded-full font-mono text-2xl font-bold text-slate-950 shadow-[0_7px_18px_rgba(15,23,42,0.1)] transition-transform group-hover:scale-[1.03] sm:text-3xl lg:text-4xl"
                          style={{
                            background:
                              `radial-gradient(circle at center, #eaf0ff 68%, transparent 69%), ` +
                              `conic-gradient(${ringColor} 0 ${progress}%, #cbd5e1 ${progress}% 100%)`,
                          }}
                        >
                          {digit}
                          {isCurrent && <span className="absolute -bottom-3 h-0 w-0 border-x-[7px] border-t-[10px] border-x-transparent border-t-sky-700" />}
                        </span>
                        <span className={`font-mono text-xs ${isSelected ? 'font-bold text-amber-800' : isHot ? 'font-bold text-red-700' : 'text-sky-800'}`}>
                          {formatPercent(percentage, 1, locale)}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-1.5 border-t border-blue-200/70 pt-4">
                  <span className="mr-2 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                    <Localize i18n_default_text="Tick sequence" />
                  </span>
                  {recentDigits.length ? recentDigits.map((digit, index) => (
                    <span
                      key={`${index}-${digit}`}
                      className={`flex h-8 w-8 items-center justify-center rounded-lg border font-mono text-sm font-bold ${
                        digit === trading.selectedDigit
                          ? 'border-amber-400 bg-amber-100 text-amber-900'
                          : digit === trading.lastDigit
                            ? 'border-sky-500 bg-sky-100 text-sky-900'
                            : 'border-slate-300 bg-white/70 text-slate-600'
                      }`}
                    >
                      {digit}
                    </span>
                  )) : <span className="text-xs text-slate-500"><Localize i18n_default_text="Waiting for market ticks" /></span>}
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 bg-blue-50/80 shadow-sm">
              <CardContent className="grid gap-x-4 gap-y-3 p-4 sm:grid-cols-2 xl:grid-cols-4">
                <NumberField label={localize('Ticks')} value={duration} onChange={setDuration} min="1" />
                <NumberField
                  label={localize('Stake')}
                  value={stake}
                  onChange={(value) => {
                    setStake(value);
                    trading.setStake(value);
                  }}
                  min="0.35"
                  suffix="USD"
                />
                <NumberField label={localize('Trades')} value={tradeCount} onChange={setTradeCount} min="1" />
                <div className="grid grid-cols-2 gap-3 xl:col-span-1">
                  <NumberField label={localize('Take profit $')} value={takeProfit} onChange={setTakeProfit} min="0" tone="green" />
                  <NumberField label={localize('Stop loss $')} value={stopLoss} onChange={setStopLoss} min="0" tone="red" />
                </div>
                <div className="grid gap-2 sm:col-span-2 xl:col-span-4 sm:grid-cols-2">
                  <ActionButton
                    label={actionLabels[0]}
                    selected={firstSelected}
                    payout={firstSelected ? proposalPayout : '—'}
                    returnPercent={firstSelected ? selectedReturnPercent : null}
                    locale={locale}
                    onClick={() => selectMode(modes.first)}
                    tone="blue"
                  />
                  <ActionButton
                    label={actionLabels[1]}
                    selected={!firstSelected}
                    payout={!firstSelected ? proposalPayout : '—'}
                    returnPercent={!firstSelected ? selectedReturnPercent : null}
                    locale={locale}
                    onClick={() => selectMode(modes.second)}
                    tone="rose"
                  />
                </div>
                <p className="flex items-center gap-2 text-xs text-slate-500 sm:col-span-2 xl:col-span-4">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-sky-700" />
                  <Localize i18n_default_text="Preview only. These controls configure a batch but do not send any orders." />
                </p>
              </CardContent>
            </Card>
          </div>

          <aside className="min-w-0">
            <div className="mb-3 rounded-xl border border-blue-200 bg-blue-50/80 p-2">
              <Select value={strategy} onValueChange={setStrategy}>
                <SelectTrigger className="border-0 bg-transparent font-semibold">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="gen-1">GEN 1 AI SCAN</SelectItem>
                  <SelectItem value="digit-frequency">Digit frequency scan</SelectItem>
                  <SelectItem value="manual">Manual batch</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Card className="overflow-hidden border-slate-200 bg-white shadow-sm xl:sticky xl:top-4">
              <CardContent className="p-0">
                <div className="flex items-center justify-between border-b px-4 py-4">
                  <h2 className="flex items-center gap-2 font-bold uppercase tracking-[0.16em] text-slate-800">
                    <History className="h-5 w-5" />
                    <Localize i18n_default_text="Live journal" />
                  </h2>
                  <span className="text-sm text-slate-500">0 <Localize i18n_default_text="total" /></span>
                </div>
                <div className="flex gap-5 border-b px-4">
                  {(['summary', 'transactions', 'journal'] as const).map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setActiveTab(tab)}
                      className={`border-b-2 px-1 py-3 text-sm font-semibold capitalize ${activeTab === tab ? 'border-rose-500 text-slate-800' : 'border-transparent text-slate-500'}`}
                    >
                      <Localize i18n_default_text={tab === 'summary' ? 'Summary' : tab === 'transactions' ? 'Transactions' : 'Journal'} />
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2 border-b p-4">
                  <Button variant="outline" disabled className="text-slate-400">
                    <Download className="mr-2 h-4 w-4" /><Localize i18n_default_text="Download" />
                  </Button>
                  <Button variant="outline" onClick={() => setJournalCleared(true)}>
                    <RotateCcw className="mr-2 h-4 w-4" /><Localize i18n_default_text="Reset" />
                  </Button>
                </div>
                <div className="p-4">
                  <div className="grid grid-cols-[1fr_1fr_1fr] border-b pb-3 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    <span><Localize i18n_default_text="Type" /></span>
                    <span className="text-center"><Localize i18n_default_text="Entry / Exit" /></span>
                    <span className="text-right"><Localize i18n_default_text="Buy price and P/L" /></span>
                  </div>
                  <div className="my-2 flex min-h-36 items-center justify-center rounded-2xl border border-dashed border-blue-300 px-5 text-center text-sm leading-6 text-slate-500">
                    <Localize i18n_default_text={
                      activeTab === 'journal'
                        ? 'Journal notes appear here when trade execution is enabled.'
                        : activeTab === 'summary'
                          ? 'No bulk session summary yet.'
                          : journalCleared
                            ? 'Journal cleared. No bulk trades have been placed.'
                            : 'Nothing fired yet. Preview mode does not place orders.'
                    } />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-x-3 gap-y-5 border-t bg-stone-50 px-4 py-4 text-xs">
                  <JournalMetric label="Total stake" value={formatAmount(0, locale)} />
                  <JournalMetric label="Total payout" value={formatAmount(0, locale)} />
                  <JournalMetric label="No. of runs" value="0" />
                  <JournalMetric label="Contracts lost" value="0" />
                  <JournalMetric label="Contracts won" value="0" />
                  <JournalMetric label="Total profit/loss" value={formatAmount(0, locale)} positive />
                </div>
              </CardContent>
            </Card>

            {trading.error && (
              <div role="status" className="mt-3 rounded-lg border border-destructive/30 bg-white/80 p-3 text-sm text-destructive">
                {trading.error}
              </div>
            )}
            <div className="mt-3 flex items-center gap-2 rounded-xl border border-sky-200 bg-white/70 p-3 text-xs text-slate-600">
              <Activity className="h-4 w-4 shrink-0 text-sky-700" />
              <Localize i18n_default_text="Market stream" />: {trading.isConnected ? localize('Connected') : localize('Waiting for connection')}
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}

function NumberField({
  label,
  value,
  onChange,
  min,
  suffix,
  tone,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  min: string;
  suffix?: string;
  tone?: 'green' | 'red';
}) {
  return (
    <div className="min-w-0">
      <Label className={`text-[10px] font-bold uppercase tracking-[0.14em] ${tone === 'green' ? 'text-emerald-800' : tone === 'red' ? 'text-rose-800' : 'text-slate-500'}`}>
        {label}
      </Label>
      <div className="relative mt-1">
        <Input
          type="number"
          min={min}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={`h-11 bg-white/70 pr-12 font-mono ${tone === 'green' ? 'border-emerald-400 bg-emerald-50/60' : tone === 'red' ? 'border-rose-400 bg-rose-50/60' : 'border-blue-300'}`}
        />
        {suffix && <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">{suffix}</span>}
      </div>
    </div>
  );
}

function ActionButton({
  label,
  selected,
  payout,
  returnPercent,
  locale,
  onClick,
  tone,
}: {
  label: string;
  selected: boolean;
  payout: string;
  returnPercent: number | null;
  locale: string;
  onClick: () => void;
  tone: 'blue' | 'rose';
}) {
  return (
    <Button
      type="button"
      onClick={onClick}
      className={`h-24 justify-between rounded-2xl px-5 text-left text-slate-950 shadow-sm ${tone === 'blue' ? 'bg-blue-500 hover:bg-blue-400' : 'bg-rose-400 hover:bg-rose-300'} ${selected ? 'ring-2 ring-slate-900 ring-offset-2' : ''}`}
    >
      <span>
        <span className="block text-xs font-bold uppercase tracking-widest">{label}</span>
        <span className="mt-1 block text-2xl font-bold">
          {returnPercent === null ? '—' : formatPercent(returnPercent, 1, locale)}
        </span>
        <span className="mt-1 block text-xs">Potential payout {payout}</span>
      </span>
      <span className="text-xs font-semibold uppercase tracking-wider">{selected ? 'Selected' : 'Preview'}</span>
    </Button>
  );
}

function JournalMetric({
  label,
  value,
  positive,
}: {
  label: string;
  value: string;
  positive?: boolean;
}) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] leading-4 text-slate-500"><Localize i18n_default_text={label} /></p>
      <p className={`truncate font-bold tabular-nums ${positive ? 'text-emerald-700' : 'text-slate-800'}`}>{value}</p>
    </div>
  );
}
