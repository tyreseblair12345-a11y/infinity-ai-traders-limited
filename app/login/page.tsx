'use client';

import Link from 'next/link';
import { Infinity } from 'lucide-react';
import { Localize } from '@deriv-com/translations';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LanguageSwitcher } from '@/components/custom/language-switcher';
import { ThemeToggle } from '@/components/custom/theme-toggle';
import { useDerivWSContext } from '@/components/custom/deriv-ws-provider';
import { useLogoSrc } from '@/components/custom/logo-src-provider';
import { useAppTranslations } from '@/components/custom/i18n-provider';

export default function LoginPage() {
  const logoSrc = useLogoSrc();
  const { localize } = useAppTranslations();
  const { auth } = useDerivWSContext();
  const isAuthenticating = auth.authState === 'authenticating';
  const logo = logoSrc ? (
    // eslint-disable-next-line @next/next/no-img-element -- branding can be a data URL from the app builder
    <img src={logoSrc} alt="" className="h-10 w-auto object-contain" />
  ) : (
    <Infinity className="h-8 w-8 text-primary" aria-hidden="true" />
  );

  return (
    <main className="flex min-h-dvh flex-col bg-background">
      <header className="flex items-center justify-between border-b border-border bg-background/90 px-4 py-3 backdrop-blur-sm sm:px-8">
        <Link href="/digits" className="flex items-center gap-3">
          {logo}
          <span className="text-lg font-bold text-foreground">Infinity AI Traders</span>
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <LanguageSwitcher />
        </div>
      </header>

      <section className="flex flex-1 items-center justify-center px-4 py-10">
        <Card className="w-full max-w-md shadow-lg shadow-slate-900/5">
          <CardHeader className="space-y-2 text-center">
            <CardTitle className="text-2xl">
              <Localize i18n_default_text="Welcome to Infinity AI" />
            </CardTitle>
            <CardDescription>
              <Localize i18n_default_text="Log in or create an account to access your trading dashboard." />
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {auth.authState === 'authenticated' ? (
              <Button asChild className="h-11 w-full">
                <Link href="/digits">
                  <Localize i18n_default_text="Go to dashboard" />
                </Link>
              </Button>
            ) : (
              <>
                <Button
                  className="h-11 w-full"
                  onClick={() => void auth.signUp()}
                  disabled={isAuthenticating}
                >
                  <Localize i18n_default_text="Create free account" />
                </Button>
                <Button
                  variant="outline"
                  className="h-11 w-full"
                  onClick={() => void auth.login()}
                  disabled={isAuthenticating}
                >
                  {isAuthenticating ? (
                    <Localize i18n_default_text="Logging in..." />
                  ) : (
                    <Localize i18n_default_text="Log in" />
                  )}
                </Button>
              </>
            )}
            {auth.error && (
              <p role="alert" className="text-sm text-destructive">
                {auth.error}
              </p>
            )}
            <p className="pt-2 text-center text-xs text-muted-foreground">
              {localize('By continuing, you agree to use the demo or real trading account responsibly.')}
            </p>
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
