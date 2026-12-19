"use client";
/** ApexChain Network Operations Intelligence Platform */

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { ENDPOINTS } from "@/lib/endpoints";
import { useI18n } from "@/i18n/i18n";
import { useSession } from "@/hooks/useSession";
import type { SessionUser } from "@/types/session";

export const dynamic = "force-static";

export default function RegisterPage() {
  const router = useRouter();
  const { storeSession } = useSession();
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password !== confirm) {
      setError(t("auth.passwordMismatch"));
      return;
    }
    if (password.length < 8) {
      setError(t("auth.passwordTooShort"));
      return;
    }

    setLoading(true);
    try {
      await api.post(ENDPOINTS.auth.register, { email, password });
      // Auto-login after registration
      const response = await api.post<{
        access_token?: string;
        refresh_token?: string;
        user?: SessionUser;
      }>(ENDPOINTS.auth.login, { email, password });
      const { access_token, refresh_token, user } = response.data ?? {};
      if (access_token && refresh_token && user) {
        storeSession(access_token, refresh_token, user);
      }
      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("auth.registrationFailed"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-sm space-y-6 p-8 pt-16">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-gray-800">{t("auth.createAccount")}</h1>
        <p className="text-sm text-gray-500">{t("auth.createAccountSubtitle")}</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4" aria-busy={loading}>
        <div className="space-y-1">
          <label htmlFor="email" className="block text-sm font-medium text-gray-700">
            {t("auth.email")}
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "register-error" : undefined}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="password" className="block text-sm font-medium text-gray-700">
            {t("auth.password")}
          </label>
          <input
            id="password"
            type="password"
            required
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "register-error" : undefined}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="confirm" className="block text-sm font-medium text-gray-700">
            {t("auth.confirmPassword")}
          </label>
          <input
            id="confirm"
            type="password"
            required
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "register-error" : undefined}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        {error && (
          <p
            id="register-error"
            role="alert"
            className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-600"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {loading ? t("auth.creatingAccount") : t("auth.createAccount")}
        </button>
      </form>

      <p className="text-center text-sm text-gray-500">
        {t("auth.alreadyHaveAccount")}{" "}
        <Link href="/login" className="text-blue-600 hover:underline">
          {t("auth.signIn")}
        </Link>
      </p>
    </div>
  );
}
