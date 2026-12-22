import { ReactNode } from "react";
/** ApexChain Network Operations Intelligence Platform */
import Navigation from "@/components/Navigation";
import RouteGuard from "@/components/RouteGuard";
// Issue #830 — memoized, so session heartbeats and query invalidations no
// longer re-render the sidebar's link tree.
// Issue #827 — navigation is the least valuable thing on the page, so it is
// wrapped in its own boundary and must never be able to take the page down.
import Sidebar from "@/components/layout/Sidebar";
import { SidebarErrorBoundary } from "@/components/layout/SidebarErrorBoundary";
// Issue #812 — the footer is translated, typed and memoized.
// Issue #811 — it is wrapped so a failure inside it (session state,
// translations) degrades to an inline retry instead of unmounting the shell.
import Footer from "@/components/layout/Footer";
import { FooterErrorBoundary } from "@/components/layout/FooterErrorBoundary";
// Issue #633 — the command palette and onboarding tour are deferred into their
// own chunks so every route stops shipping them before first paint.
import {
  DeferredCommandPalette,
  DeferredOnboardingTour,
} from "@/components/shell/deferred-overlays";
import { ToastProvider } from "@/components/ui/toast";
import { I18nProvider } from "@/i18n/i18n";
import { OfflineBanner } from "@/components/shared/OfflineBanner";
import { WebVitalsReporter } from "@/components/performance/web-vitals";
import { env } from "@/lib/config/env";
import "@/lib/register-sw";
import { ReactQueryProvider } from "@/providers/react-query";
import { SessionProvider } from "@/providers/session";
import { headers } from "next/headers";
import { locales, localeNames, defaultLocale } from "@/i18n/config";
import "./globals.css";

interface MetadataProps {
  params: Promise<Record<string, never>>;
}

async function getLocaleFromCookie(): Promise<string> {
  const cookieStore = await headers();
  const localeCookie = cookieStore.get("preferred-locale");
  if (localeCookie && (locales as readonly string[]).includes(localeCookie)) {
    return localeCookie;
  }
  return defaultLocale;
}

export async function generateMetadata({ params }: MetadataProps) {
  const locale = await getLocaleFromCookie();
  const localeName = localeNames[locale as keyof typeof localeNames] || "English";
  const isEnglish = locale === "en";

  const titleDefault = isEnglish
    ? "ApexChain — Network Operations Intelligence"
    : locale === "es"
    ? "ApexChain — Inteligencia de Operaciones de Red"
    : "ApexChain — Inteligência de Operações de Rede";

  const description = isEnglish
    ? "Enterprise network operations intelligence platform. Real-time outage management, SLA enforcement, automated blockchain payments, and advanced analytics."
    : locale === "es"
    ? "Plataforma de inteligencia de operaciones de red empresarial. Gestión de interrupciones en tiempo real, cumplimiento de SLA, pagos automatizados en blockchain y análisis avanzados."
    : "Plataforma de inteligência de operações de rede empresarial. Gestão de interrupções em tempo real, aplicação de SLA, pagamentos automatizados em blockchain e análises avançadas.";

  const ogTitle = isEnglish
    ? "ApexChain — Network Operations Intelligence"
    : locale === "es"
    ? "ApexChain — Inteligencia de Operaciones de Red"
    : "ApexChain — Inteligência de Operações de Rede";

  const ogDescription = isEnglish
    ? "Enterprise network operations intelligence platform. Real-time outage management, SLA enforcement, and automated blockchain payments."
    : locale === "es"
    ? "Plataforma de inteligencia de operaciones de red empresarial. Gestión de interrupciones en tiempo real, cumplimiento de SLA y pagos automatizados en blockchain."
    : "Plataforma de inteligência de operações de rede empresarial. Gestão de interrupções em tempo real, aplicação de SLA e pagamentos automatizados em blockchain.";

  return {
    title: {
      default: titleDefault,
      template: "%s | ApexChain",
    },
    description,
    keywords: [
      "ApexChain",
      "network operations",
      "outage management",
      "SLA",
      "blockchain payments",
      "Stellar",
      "telecom",
    ],
    authors: [{ name: "ApexChain" }],
    creator: "ApexChain",
    publisher: "ApexChain",
    metadataBase: new URL(env.APP_URL),
    openGraph: {
      title: ogTitle,
      description: ogDescription,
      url: env.APP_URL,
      siteName: "ApexChain",
      locale: locale === "en" ? "en_US" : locale === "es" ? "es_ES" : "pt_BR",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description: ogDescription,
    },
    robots: {
      index: true,
      follow: true,
    },
    icons: {
      icon: [
        { url: "/icon.svg", type: "image/svg+xml" },
      ],
      apple: [
        { url: "/apple-icon.svg", type: "image/svg+xml" },
      ],
    },
  };
}

interface RootLayoutProps {
  children: ReactNode;
}

// Issue #1155 — keep the bypass link translated without pulling the client
// i18n provider into the server layout.
const skipToContentLabels: Record<string, string> = {
  en: "Skip to content",
  es: "Saltar al contenido",
  pt: "Pular para o conteúdo",
};

export default async function RootLayout({ children }: RootLayoutProps) {
  const locale = await getLocaleFromCookie();
  const skipToContentLabel =
    skipToContentLabels[locale] ?? skipToContentLabels.en;

  return (
    <html lang={locale}>
      <head>
        {/* Issue #1168 — the Content-Security-Policy is served as an HTTP
            header from next.config.mjs so directives such as frame-ancestors
            are actually enforced. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                function getTheme() {
                  // Issue #619 — read the namespaced key first, falling back
                  // to the legacy bare "theme" key for pre-migration users.
                  const stored = localStorage.getItem('apexchain.theme') || localStorage.getItem('theme');
                  if (stored) return stored;
                  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
                }
                const theme = getTheme();
                if (theme === 'dark') {
                  document.documentElement.classList.add('dark');
                } else {
                  document.documentElement.classList.remove('dark');
                }
              })();
            `
          }}
        />
      </head>
      {/* Column flex so the shell fills the viewport, the sidebar can scroll
          independently of the page (#824), and the footer is pushed to the
          bottom of short pages. */}
      <body className="flex min-h-screen flex-col">
        {/* Issue #1155 — first focusable element in the document, letting
            keyboard users bypass the navigation and sidebar. `main` is given
            tabIndex={-1} below so the fragment target can receive focus. */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-blue-700 focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-blue-600 dark:focus:bg-slate-900 dark:focus:text-blue-300"
        >
          {skipToContentLabel}
        </a>
        <WebVitalsReporter />
        <ReactQueryProvider>
          <SessionProvider>
            <ToastProvider>
              <I18nProvider>
                <RouteGuard>
                  <Navigation />
                  {/* #827 — navigation failure must not take the page with it. */}
                  <div className="flex min-h-0 flex-1">
                    <SidebarErrorBoundary>
                      <Sidebar />
                    </SidebarErrorBoundary>
                    <main
                      id="main-content"
                      role="main"
                      tabIndex={-1}
                      className="min-w-0 flex-1"
                    >
                      {children}
                    </main>
                  </div>
                  <FooterErrorBoundary>
                    <Footer />
                  </FooterErrorBoundary>
                  <DeferredCommandPalette />
                  <DeferredOnboardingTour />
                  <OfflineBanner />
                </RouteGuard>
              </I18nProvider>
            </ToastProvider>
          </SessionProvider>
        </ReactQueryProvider>
      </body>
    </html>
  );
}
