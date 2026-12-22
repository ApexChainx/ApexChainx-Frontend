/** ApexChain Network Operations Intelligence Platform */
import Link from "next/link";

/**
 * Issue #1165 — branded 404 for unknown App Router routes. Rendered inside
 * the root layout (navigation, sidebar, footer and providers stay intact) so
 * users can recover without losing the app shell. Kept as a server component
 * with semantic landmarks and visible focus styles.
 */
export default function NotFound() {
  return (
    <section
      aria-labelledby="not-found-title"
      className="flex min-h-[60vh] items-center justify-center px-4 py-12 sm:px-6"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-600 dark:text-blue-400">
          404
        </p>
        <h1
          id="not-found-title"
          className="mt-3 text-2xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-3xl"
        >
          Page not found
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-600 dark:text-slate-300">
          The page you’re looking for doesn’t exist or may have moved. Check
          the address or head back to a workspace view.
        </p>
        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            Back to dashboard
          </Link>
          <Link
            href="/outages"
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            View outages
          </Link>
        </div>
      </div>
    </section>
  );
}
