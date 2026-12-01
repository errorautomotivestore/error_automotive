"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2, ShieldAlert } from "lucide-react";
import { getSupabaseClient } from "@/lib/supabase-client";

function AuthCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<"verifying" | "verified" | "error">(
    "verifying"
  );
  const [message, setMessage] = useState(
    "Confirming your email verification..."
  );

  useEffect(() => {
    const run = async () => {
      const supabase = getSupabaseClient();
      if (!supabase) {
        setStatus("error");
        setMessage("Supabase is not configured.");
        return;
      }

      const code = searchParams.get("code");
      const tokenHash = searchParams.get("token_hash");
      const type = searchParams.get("type") as
        | "signup"
        | "email"
        | "recovery"
        | "magiclink"
        | null;
      const nextParam = searchParams.get("next") || "/account";

      try {
        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) throw error;
        } else if (tokenHash && type) {
          const { error } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type,
          });
          if (error) throw error;
        } else {
          // Hash fragment tokens (#access_token=...) are handled by detectSessionInUrl
          const { data, error } = await supabase.auth.getSession();
          if (error) throw error;
          if (!data.session) {
            setStatus("verified");
            setMessage(
              "Email verified! You can now sign in with your email & password."
            );
            return;
          }
        }

        setStatus("verified");
        setMessage("Email verified successfully! Redirecting you now...");
        setTimeout(() => {
          router.replace(nextParam.startsWith("/") ? nextParam : "/account");
        }, 1200);
      } catch (err) {
        setStatus("error");
        setMessage(
          err instanceof Error
            ? err.message
            : "Verification link expired or already used. Please request a fresh verification email."
        );
      }
    };

    void run();
  }, [router, searchParams]);

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-2xl border border-[#ECEDEF] bg-white p-6 text-center shadow-xs">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#F4F5F7]">
          {status === "verifying" && (
            <Loader2 className="h-7 w-7 animate-spin text-[#0F294A]" />
          )}
          {status === "verified" && (
            <CheckCircle2 className="h-7 w-7 text-emerald-600" />
          )}
          {status === "error" && (
            <ShieldAlert className="h-7 w-7 text-red-600" />
          )}
        </div>

        <h1 className="font-display text-xl font-extrabold text-[#111318]">
          {status === "verifying"
            ? "Verifying Your Account"
            : status === "verified"
            ? "Email Verified"
            : "Verification Issue"}
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-zinc-600">{message}</p>

        <div className="mt-6 flex flex-col gap-2">
          <Link
            href="/account"
            className="flex min-h-[44px] items-center justify-center rounded-xl bg-[#0F294A] px-4 text-xs font-bold text-white hover:bg-[#091B33]"
          >
            Go to Account
          </Link>
          <Link
            href="/"
            className="flex min-h-[44px] items-center justify-center rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-4 text-xs font-semibold text-[#111318]"
          >
            Back to Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-16 text-center text-sm text-zinc-500">
          Completing verification...
        </div>
      }
    >
      <AuthCallbackContent />
    </Suspense>
  );
}
