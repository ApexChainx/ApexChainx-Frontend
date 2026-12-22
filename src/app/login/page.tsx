"use client";
/** ApexChain Network Operations Intelligence Platform */

import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import LoginForm from "@/components/auth/LoginForm";
import { REDIRECT_KEY } from "@/lib/auth/redirect";
import { saveRedirect } from "@/lib/auth/redirectStorage";

export const dynamic = "force-static";

function LoginRedirectCapture() {
  const params = useSearchParams();
  const redirect = params?.get(REDIRECT_KEY);

  useEffect(() => {
    if (redirect) {
      // saveRedirect sanitizes the target before it is stored.
      saveRedirect(redirect);
    }
  }, [redirect]);

  return <LoginForm />;
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginForm />}>
      <LoginRedirectCapture />
    </Suspense>
  );
}
