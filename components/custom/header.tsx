'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { FocusScope } from '@radix-ui/react-focus-scope';
import { Infinity, LogOut, Menu, X, LayoutDashboard, CandlestickChart, Bot, Boxes, FlaskConical, BookOpen, Layers3, ShieldCheck, ScrollText } from 'lucide-react';
import { Localize } from '@deriv-com/translations';
import { Button } from '@/components/ui/button';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { formatBalance } from '@/lib/locale-format';
import { useAppTranslations } from '@/components/custom/i18n-provider';
import type { AuthState, DerivAccount } from '@deriv/core';

interface HeaderProps {
  authState: AuthState;
  accounts: DerivAccount[];
  activeAccount: DerivAccount | null;
  onLogin: () => Promise<void>;
  onLogout: () => void;
  onSwitchAccount: (accountId: string) => Promise<void>;
  /** When provided, a Sign up button is rendered to the right of the Log in button. */
  onSignUp?: () => Promise<void>;
  /** Logo source URL or data URL. When omitted, a placeholder badge is shown until
   *  the user provides a logo via the app builder (passed as a data URL via PREVIEW_BRANDING). */
  logoSrc?: string;
  /** App name used for the header text and the fallback logo letter when no logoSrc
   *  is provided. Prefers the live preview / Customise name, then
   *  NEXT_PUBLIC_DERIV_APP_NAME, then 'Deriv Trading'. */
  appName?: string;
  /**
   * When false, hide the name text next to the logo. Defaults to the
   * NEXT_PUBLIC_DERIV_SHOW_APP_NAME env var (true when unset).
   */
  showAppName?: boolean;
  /** Route to the dedicated login screen; null preserves inert editor auth actions. */
  authPageHref?: string | null;
  /** Active navigation label for page-specific header highlighting. */
  activeNavItem?: string;
}

function AccountLabel({ type }: { type: 'demo' | 'real' }) {
  return (
    <span
      className={cn(
        'text-sm font-medium whitespace-nowrap truncate',
        type === 'demo' ? 'text-orange-500' : 'text-emerald-600'
      )}
    >
      {type === 'demo' ? (
        <Localize i18n_default_text="Demo account" />
      ) : (
        <Localize i18n_default_text="Real account" />
      )}
    </span>
  );
}

function resolveHeaderAppName(appName?: string): string {
  const fromEnv = process.env.NEXT_PUBLIC_DERIV_APP_NAME?.trim();
  return appName?.trim() || fromEnv || 'Infinity AI Traders';
}

function resolveShowAppName(showAppName?: boolean): boolean {
  if (typeof showAppName === 'boolean') return showAppName;
  return process.env.NEXT_PUBLIC_DERIV_SHOW_APP_NAME !== 'false';
}

function AuthButtons({
  isAuthenticated,
  isAuthenticating,
  onLogin,
  onLogout,
  onSignUp,
  authPageHref,
}: {
  isAuthenticated: boolean;
  isAuthenticating: boolean;
  onLogin: () => Promise<void>;
  onLogout: () => void;
  onSignUp?: () => Promise<void>;
  authPageHref?: string | null;
}) {
  if (isAuthenticated) {
    return (
      <Button variant="outline" size="sm" className="shrink-0" onClick={onLogout}>
        <Localize i18n_default_text="Log out" />
      </Button>
    );
  }

  return (
    <div className="flex items-center gap-2">
      {authPageHref ? (
        <Button variant="outline" size="sm" asChild>
          <Link href={authPageHref}>
            <Localize i18n_default_text="Log in" />
          </Link>
        </Button>
      ) : (
        <Button variant="outline" size="sm" onClick={onLogin} disabled={isAuthenticating}>
          {isAuthenticating ? <Localize i18n_default_text="Logging in..." /> : <Localize i18n_default_text="Log in" />}
        </Button>
      )}
      {onSignUp && (
        authPageHref ? (
          <Button size="sm" asChild>
            <Link href={`${authPageHref}?intent=signup`}>
              <Localize i18n_default_text="Sign up" />
            </Link>
          </Button>
        ) : (
          <Button size="sm" onClick={onSignUp} disabled={isAuthenticating}>
            <Localize i18n_default_text="Sign up" />
          </Button>
        )
      )}
    </div>
  );
}

function preventDismissFromPopoverOrHeader(event: {
  preventDefault: () => void;
  target: EventTarget | null;
  detail?: { originalEvent?: Event };
}) {
  const node = event.detail?.originalEvent?.target ?? event.target;
  if (
    node instanceof Element &&
    node.closest('[data-radix-popper-content-wrapper], [data-radix-popover-content], header')
  ) {
    event.preventDefault();
  }
}

function MobileAuthButtons({
  isAuthenticated,
  isAuthenticating,
  onLogin,
  onLogout,
  onSignUp,
  authPageHref,
}: {
  isAuthenticated: boolean;
  isAuthenticating: boolean;
  onLogin: () => Promise<void>;
  onLogout: () => void;
  onSignUp?: () => Promise<void>;
  authPageHref?: string | null;
}) {
  const className = 'w-full h-11 font-semibold';

  if (isAuthenticated) {
    return (
      <Button variant="outline" className={className} onClick={onLogout}>
        <LogOut className="h-4 w-4 mr-2" />
        <Localize i18n_default_text="Log out" />
      </Button>
    );
  }

  return (
    <>
      {authPageHref ? (
        <Button variant="outline" className={cn(className, 'bg-transparent hover:bg-transparent')} asChild>
          <Link href={authPageHref}>
            <Localize i18n_default_text="Log in" />
          </Link>
        </Button>
      ) : (
        <Button
          variant="outline"
          className={cn(className, 'bg-transparent hover:bg-transparent')}
          onClick={onLogin}
          disabled={isAuthenticating}
        >
          {isAuthenticating ? <Localize i18n_default_text="Logging in..." /> : <Localize i18n_default_text="Log in" />}
        </Button>
      )}
      {onSignUp && (
        authPageHref ? (
          <Button className={className} asChild>
            <Link href={`${authPageHref}?intent=signup`}>
              <Localize i18n_default_text="Sign up" />
            </Link>
          </Button>
        ) : (
          <Button className={className} onClick={onSignUp} disabled={isAuthenticating}>
            <Localize i18n_default_text="Sign up" />
          </Button>
        )
      )}
    </>
  );
}

export function Header({
  authState,
  accounts,
  activeAccount,
  onLogin,
  onLogout,
  onSwitchAccount,
  onSignUp,
  logoSrc,
  appName,
  showAppName,
  authPageHref = '/login',
  activeNavItem,
}: HeaderProps) {
  const { localize, locale } = useAppTranslations();
  const [logoError, setLogoError] = useState(false);
  const resolvedName = resolveHeaderAppName(appName);
  const shouldShowName = resolveShowAppName(showAppName);
  const [accountSwitcherOpen, setAccountSwitcherOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const [menuTop, setMenuTop] = useState(0);
  const isAuthenticated = authState === 'authenticated';
  const isAuthenticating = authState === 'authenticating';
  const navItems = [
    { label: 'Dashboard', href: '/digits', icon: LayoutDashboard },
    { label: 'Charts', href: '/charts', icon: CandlestickChart },
    { label: 'Auto Trader', href: '/auto-trader', icon: Bot },
    { label: 'Bulk Trader', href: '/bulk-trader', icon: Boxes },
    { label: 'Lab', href: '/digits', icon: FlaskConical },
    { label: 'Journal', href: '/reports', icon: BookOpen },
    { label: 'Strategies', href: '/strategies', icon: Layers3 },
    { label: 'Admin Panel', href: '/digits', icon: ShieldCheck },
    { label: 'Logging', href: '/reports', icon: ScrollText },
  ];

  useLayoutEffect(() => {
    if (!mobileMenuOpen) return;
    const el = headerRef.current;
    const sync = () => {
      if (el) setMenuTop(el.getBoundingClientRect().bottom);
    };
    sync();
    window.addEventListener('resize', sync);
    const mq = typeof window.matchMedia === 'function' ? window.matchMedia('(min-width: 1536px)') : null;
    const closeIf2xl = () => {
      if (mq?.matches) setMobileMenuOpen(false);
    };
    mq?.addEventListener('change', closeIf2xl);
    return () => {
      window.removeEventListener('resize', sync);
      mq?.removeEventListener('change', closeIf2xl);
    };
  }, [mobileMenuOpen]);

  const accountPanel = !isAuthenticated ? (
    <div className="hidden shrink-0 rounded-xl border border-sky-300 bg-sky-50 px-3 py-1.5 text-left sm:block">
      <p className="text-[10px] font-medium text-sky-800">Demo account</p>
      <p className="whitespace-nowrap text-sm font-bold text-slate-950">30,231.80 USD</p>
    </div>
  ) : activeAccount ? (
    <Popover open={accountSwitcherOpen} onOpenChange={setAccountSwitcherOpen}>
      <PopoverTrigger asChild>
        <button className="flex shrink-0 items-center gap-2 rounded-xl border border-sky-300 bg-sky-50 px-3 py-1.5 text-left transition-colors hover:bg-sky-100">
          <div className="min-w-0">
            <AccountLabel type={activeAccount.account_type} />
            <p className="whitespace-nowrap text-sm font-bold text-slate-950">
              {formatBalance(activeAccount.balance, locale)} {activeAccount.currency}
            </p>
          </div>
          <svg
            className={cn('h-4 w-4 text-muted-foreground transition-transform', accountSwitcherOpen && 'rotate-180')}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="z-[100] w-64 p-2">
        <div className="space-y-1">
          {accounts.map((account) => (
            <button
              key={account.account_id}
              onClick={() => {
                onSwitchAccount(account.account_id);
                setAccountSwitcherOpen(false);
              }}
              className={cn(
                'w-full rounded-lg px-3 py-2.5 text-left transition-colors',
                account.account_id === activeAccount.account_id ? 'bg-muted' : 'hover:bg-muted/50'
              )}
            >
              <AccountLabel type={account.account_type} />
              <p className="text-base font-bold text-foreground">
                {formatBalance(account.balance, locale)} {account.currency}
              </p>
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  ) : null;

  const headerBar = (
    <header ref={headerRef} className="sticky top-0 z-50 flex min-h-[68px] items-center gap-3 border-b bg-background/90 px-4 py-2 backdrop-blur-sm">
      <div className="flex shrink-0 items-center gap-3">
        {!logoSrc || logoError ? (
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 font-bold text-primary">
            <Infinity className="h-6 w-6" />
          </div>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- next/image is avoided here intentionally: it errors in the optimizer when /logo.png is absent locally; a plain img with onError gives the same silent fallback behaviour
          <img
            src={logoSrc}
            alt={localize('App Logo')}
            className="h-10 w-auto object-contain"
            onError={() => setLogoError(true)}
          />
        )}
        {shouldShowName && (
          <h1 className="hidden whitespace-nowrap text-lg font-bold text-slate-950 md:block">
            {resolvedName}
          </h1>
        )}
      </div>
      {accountPanel}
      <nav className="hidden min-w-0 flex-1 items-center justify-center gap-1 px-1 2xl:flex" aria-label="Main navigation">
        {navItems.map(({ label, href, icon: Icon }) => (
          <Link
            key={label}
            href={href}
            className={cn(
              'inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border px-3 text-xs font-semibold transition-colors',
              label === (activeNavItem ?? 'Dashboard')
                ? 'border-sky-200 bg-sky-50 text-sky-800 shadow-sm'
                : 'border-slate-200 bg-white text-slate-700 shadow-sm hover:border-sky-200 hover:bg-sky-50'
            )}
          >
            <Icon aria-hidden="true" className="h-4 w-4" />
            {label}
          </Link>
        ))}
      </nav>
      <div className="ml-auto flex shrink-0 items-center gap-3">
        <div className="hidden items-center gap-3 lg:flex">
          <AuthButtons
            isAuthenticated={isAuthenticated}
            isAuthenticating={isAuthenticating}
            onLogin={onLogin}
            onLogout={onLogout}
            onSignUp={onSignUp}
            authPageHref={authPageHref}
          />
        </div>
        <DialogPrimitive.Trigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="2xl:hidden shrink-0"
            aria-label={localize('Main menu')}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </DialogPrimitive.Trigger>
      </div>
    </header>
  );

  return (
    <DialogPrimitive.Root modal={false} open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
      {/* modal=false keeps the header X and portaled popovers interactive */}
      {headerBar}
      {/* Portal to body: Content is position:fixed z-[100], but a class z-index is
          trapped in the edit-mode `sticky z-50` wrapper, so chart FixedZones at
          z-[60] still steal Appearance/Language clicks ("Gráfico · no editable"). */}
      <DialogPrimitive.Portal>
      <FocusScope loop trapped={mobileMenuOpen}>
      <DialogPrimitive.Content
        aria-modal="true"
        className="fixed inset-x-0 bottom-0 z-[100] flex flex-col bg-background 2xl:hidden outline-none"
        style={{ top: menuTop }}
        onPointerDownOutside={preventDismissFromPopoverOrHeader}
        onInteractOutside={preventDismissFromPopoverOrHeader}
        onFocusOutside={preventDismissFromPopoverOrHeader}
      >
        <div className="flex-1 overflow-y-auto px-6 pt-4 space-y-6">
          <div className="space-y-2 text-left">
            <DialogPrimitive.Title className="text-lg font-semibold leading-none tracking-tight">
              <Localize i18n_default_text="Main menu" />
            </DialogPrimitive.Title>
            <DialogPrimitive.Description className="text-sm text-muted-foreground">
              <Localize i18n_default_text="Choose a section or sign in to your account." />
            </DialogPrimitive.Description>
          </div>
          <div className="space-y-3">
            <nav className="grid gap-2" aria-label="Main navigation">
              {navItems.map(({ label, href, icon: Icon }) => (
                <Link
                  key={label}
                  href={href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 rounded-lg border border-border px-3 py-2.5 text-sm font-medium hover:bg-muted/50"
                >
                  <Icon aria-hidden="true" className="h-4 w-4" />
                  {label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
        <div className="mt-auto px-6 pb-8 pt-4 flex flex-col gap-3 border-t border-border">
          <MobileAuthButtons
            isAuthenticated={isAuthenticated}
            isAuthenticating={isAuthenticating}
            onLogin={onLogin}
            onLogout={() => {
              setMobileMenuOpen(false);
              onLogout();
            }}
            onSignUp={onSignUp}
            authPageHref={authPageHref}
          />
        </div>
      </DialogPrimitive.Content>
      </FocusScope>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
