"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  KeyRound,
  LogOut,
  Mail,
  MessageCircle,
  Package,
  RefreshCw,
  ShieldCheck,
  Truck,
  UserCheck,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { updateUserProfile } from "@/lib/data-service";
import {
  buildCourierTrackingUrl,
  buildWhatsAppUrl,
  formatInr,
  storeConfig,
} from "@/lib/store-config";
import { getSupabaseClient } from "@/lib/supabase-client";
import { OrderStatus } from "@/lib/types";

const ORDER_STEPS: OrderStatus[] = [
  "Confirmed",
  "Packed",
  "Dispatched",
  "Delivered",
];

const INDIAN_STATES = [
  "Maharashtra",
  "Delhi NCR",
  "Karnataka",
  "Tamil Nadu",
  "Telangana",
  "Gujarat",
  "Kerala",
  "Uttar Pradesh",
  "Rajasthan",
  "West Bengal",
  "Punjab",
  "Haryana",
  "Madhya Pradesh",
  "Other Indian State",
];

export default function AccountPage() {
  const {
    user,
    profile,
    isAdmin,
    authLoading,
    orders,
    refreshProfile,
    refreshData,
    signOut,
    showToast,
  } = useStore();
  const [refreshingOrders, setRefreshingOrders] = useState(false);

  const [authTab, setAuthTab] = useState<"signin" | "signup" | "reset">(
    "signin"
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);
  const [needsVerificationEmail, setNeedsVerificationEmail] = useState<
    string | null
  >(null);

  // Editable Profile Shipping Form
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editAddress, setEditAddress] = useState("");
  const [editCity, setEditCity] = useState("");
  const [editState, setEditState] = useState("Maharashtra");
  const [editPincode, setEditPincode] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  // Change Password Form
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  useEffect(() => {
    if (profile) {
      setEditName(profile.fullName || "");
      setEditPhone(profile.phone || "");
      setEditAddress(profile.addressLine || "");
      setEditCity(profile.city || "");
      setEditState(profile.state || "Maharashtra");
      setEditPincode(profile.pincode || "");
    }
  }, [profile]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);
    setNeedsVerificationEmail(null);

    const supabase = getSupabaseClient();
    if (!supabase) {
      setAuthError("Supabase Auth is not configured.");
      return;
    }

    setAuthSubmitting(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    setAuthSubmitting(false);

    if (error) {
      if (error.message.toLowerCase().includes("email not confirmed")) {
        setNeedsVerificationEmail(email.trim().toLowerCase());
        setAuthError(
          "Your email is not verified yet. Please click the verification link sent to your inbox."
        );
      } else {
        setAuthError(error.message);
      }
      return;
    }

    showToast("Signed in successfully");
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);
    setNeedsVerificationEmail(null);

    const supabase = getSupabaseClient();
    if (!supabase) {
      setAuthError("Supabase Auth is not configured.");
      return;
    }

    if (password.length < 6) {
      setAuthError("Password must be at least 6 characters.");
      return;
    }

    setAuthSubmitting(true);
    const cleanEmail = email.trim().toLowerCase();
    const redirectTo =
      typeof window !== "undefined"
        ? `${window.location.origin}/auth/callback`
        : undefined;

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        emailRedirectTo: redirectTo,
        data: {
          full_name: fullName.trim(),
          phone: phone.trim(),
        },
      },
    });
    setAuthSubmitting(false);

    if (error) {
      setAuthError(error.message);
      return;
    }

    if (data.user && data.session) {
      showToast("Account created & signed in!");
    } else {
      setNeedsVerificationEmail(cleanEmail);
      setAuthSuccess(
        `Verification email sent to ${cleanEmail}. Check your inbox (and spam folder) and click the verification link before signing in.`
      );
      setAuthTab("signin");
    }
  };

  const handleResendVerification = async () => {
    const targetEmail = needsVerificationEmail || email.trim().toLowerCase();
    if (!targetEmail) return;
    const supabase = getSupabaseClient();
    if (!supabase) return;

    setAuthSubmitting(true);
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: targetEmail,
      options: {
        emailRedirectTo:
          typeof window !== "undefined"
            ? `${window.location.origin}/auth/callback`
            : undefined,
      },
    });
    setAuthSubmitting(false);

    if (error) {
      setAuthError(error.message);
    } else {
      setAuthSuccess(`Fresh verification email sent to ${targetEmail}.`);
      setAuthError(null);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);

    const supabase = getSupabaseClient();
    if (!supabase) return;

    setAuthSubmitting(true);
    const { error } = await supabase.auth.resetPasswordForEmail(
      email.trim().toLowerCase(),
      {
        redirectTo:
          typeof window !== "undefined"
            ? `${window.location.origin}/auth/callback`
            : undefined,
      }
    );
    setAuthSubmitting(false);

    if (error) {
      setAuthError(error.message);
    } else {
      setAuthSuccess("Password reset link sent to your email.");
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingProfile(true);
    try {
      await updateUserProfile(user.id, {
        fullName: editName.trim(),
        phone: editPhone.trim(),
        addressLine: editAddress.trim(),
        city: editCity.trim(),
        state: editState,
        pincode: editPincode.trim(),
      });
      await refreshProfile();
      showToast("Saved shipping profile to DB");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not save profile."
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMsg(null);
    if (!user) return;
    if (newPassword.length < 6) {
      setPasswordMsg({
        ok: false,
        text: "New password must be at least 6 characters.",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordMsg({
        ok: false,
        text: "Passwords do not match.",
      });
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) return;

    setUpdatingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (error) throw error;

      await updateUserProfile(user.id, { mustChangePassword: false });
      await refreshProfile();
      setNewPassword("");
      setConfirmPassword("");
      setPasswordMsg({
        ok: true,
        text: "Password updated! You can now use your new private password.",
      });
      showToast("Password changed successfully");
    } catch (err) {
      setPasswordMsg({
        ok: false,
        text:
          err instanceof Error ? err.message : "Could not update password.",
      });
    } finally {
      setUpdatingPassword(false);
    }
  };

  if (authLoading) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center text-sm text-zinc-500">
        Loading account...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-3 py-8 sm:px-6 sm:py-12">
        <div className="rounded-2xl border border-[#ECEDEF] bg-white p-5 shadow-xs sm:p-7">
          <div className="text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#F4F5F7] text-[#0F294A]">
              <Mail className="h-6 w-6" />
            </div>
            <h1 className="font-display text-xl font-extrabold text-[#111318]">
              {authTab === "signin"
                ? "Sign In to Error Automotive"
                : authTab === "signup"
                ? "Create Verified Account"
                : "Reset Your Password"}
            </h1>
            <p className="mt-1 text-xs text-zinc-500">
              Track orders, manage shipping details &amp; password
            </p>
          </div>

          {/* Auth Tab Toggle */}
          <div className="mt-5 grid grid-cols-2 gap-2 rounded-xl bg-[#F4F5F7] p-1">
            <button
              type="button"
              onClick={() => {
                setAuthTab("signin");
                setAuthError(null);
              }}
              className={`min-h-[38px] rounded-lg text-xs font-bold transition ${
                authTab === "signin"
                  ? "bg-white text-[#111318] shadow-xs"
                  : "text-zinc-600"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab("signup");
                setAuthError(null);
              }}
              className={`min-h-[38px] rounded-lg text-xs font-bold transition ${
                authTab === "signup"
                  ? "bg-white text-[#111318] shadow-xs"
                  : "text-zinc-600"
              }`}
            >
              Create Account
            </button>
          </div>

          {authSuccess && (
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-900">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                <span>{authSuccess}</span>
              </div>
            </div>
          )}

          {authError && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700"
            >
              {authError}
            </div>
          )}

          {needsVerificationEmail && (
            <button
              type="button"
              onClick={handleResendVerification}
              disabled={authSubmitting}
              className="mt-3 w-full rounded-xl border border-[#0F294A]/25 bg-sky-50 py-2.5 text-xs font-bold text-[#0F294A] hover:bg-sky-100"
            >
              Resend Verification Email to {needsVerificationEmail}
            </button>
          )}

          {authTab === "signin" && (
            <form onSubmit={handleSignIn} className="mt-5 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-700">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="min-h-[44px] w-full rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3.5 text-base text-[#111318] focus:border-[#0F294A] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-700">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="min-h-[44px] w-full rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3.5 text-base text-[#111318] focus:border-[#0F294A] focus:bg-white focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={authSubmitting}
                className="min-h-[46px] w-full rounded-xl bg-[#0F294A] text-xs font-extrabold text-white hover:bg-[#091B33] disabled:opacity-50"
              >
                {authSubmitting ? "Signing In..." : "Sign In"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setAuthTab("reset");
                  setAuthError(null);
                  setAuthSuccess(null);
                }}
                className="w-full py-1 text-center text-xs font-semibold text-zinc-500 hover:text-[#0F294A]"
              >
                Forgot password?
              </button>

              <p className="rounded-xl bg-[#F4F5F7] p-3 text-center text-[11px] leading-relaxed text-zinc-600">
                Ordered at checkout? Sign in with your order email &amp; temporary password{" "}
                <strong className="text-[#0F294A]">
                  {storeConfig.defaultCustomerPassword}
                </strong>
                , then set your new password.
              </p>
            </form>
          )}

          {authTab === "signup" && (
            <form onSubmit={handleSignUp} className="mt-5 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-700">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Rohan Sharma"
                  className="min-h-[44px] w-full rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3.5 text-base text-[#111318] focus:border-[#0F294A] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-700">
                  WhatsApp / Mobile Number
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) =>
                    setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
                  }
                  placeholder="10-digit mobile number"
                  className="min-h-[44px] w-full rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3.5 text-base text-[#111318] focus:border-[#0F294A] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-700">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="min-h-[44px] w-full rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3.5 text-base text-[#111318] focus:border-[#0F294A] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-700">
                  Create Password (min 6 chars) *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="min-h-[44px] w-full rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3.5 text-base text-[#111318] focus:border-[#0F294A] focus:bg-white focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={authSubmitting}
                className="min-h-[46px] w-full rounded-xl bg-[#0F294A] text-xs font-extrabold text-white hover:bg-[#091B33] disabled:opacity-50"
              >
                {authSubmitting ? "Creating Account..." : "Create Account"}
              </button>
            </form>
          )}

          {authTab === "reset" && (
            <form onSubmit={handleResetPassword} className="mt-5 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-700">
                  Account Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="min-h-[44px] w-full rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3.5 text-base text-[#111318] focus:border-[#0F294A] focus:bg-white focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={authSubmitting}
                className="min-h-[46px] w-full rounded-xl bg-[#0F294A] text-xs font-extrabold text-white hover:bg-[#091B33] disabled:opacity-50"
              >
                Send Password Reset Email
              </button>
              <button
                type="button"
                onClick={() => setAuthTab("signin")}
                className="w-full py-1 text-center text-xs font-semibold text-zinc-500 hover:text-[#111318]"
              >
                Back to Sign In
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-3 py-6 sm:px-6 sm:py-10">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#ECEDEF] bg-white p-4 sm:p-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#0F294A] text-white">
            <UserCheck className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate font-display text-lg font-extrabold text-[#111318] sm:text-xl">
                {profile?.fullName || user.email}
              </h1>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                <CheckCircle2 className="h-3 w-3" /> Active Account
              </span>
              {isAdmin && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#0F294A] px-2.5 py-0.5 text-[11px] font-bold text-white">
                  <ShieldCheck className="h-3 w-3" /> Store Admin
                </span>
              )}
            </div>
            <p className="break-all text-xs text-zinc-500">{user.email}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <Link
              href="/admin"
              className="flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0F294A] px-4 text-xs font-bold text-white hover:bg-[#091B33]"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Admin Console</span>
            </Link>
          )}
          <button
            type="button"
            onClick={signOut}
            className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3.5 text-xs font-bold text-[#111318] hover:bg-zinc-200"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Action Required Banner when on temp password WELCOMEERROR */}
      {profile?.mustChangePassword && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
          <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <div>
            <p className="font-display text-sm font-extrabold">
              Action Required: Change Your Temporary Password
            </p>
            <p className="mt-0.5 leading-relaxed text-amber-900">
              Your account was auto-created during checkout with default password{" "}
              <code className="rounded bg-white px-1.5 py-0.5 font-bold">
                {storeConfig.defaultCustomerPassword}
              </code>
              . Please set your own private password in the{" "}
              <strong>Change Password</strong> section below.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column on Desktop (Below Orders on Mobile): Shipping Profile + Change Password */}
        <div className="order-2 min-w-0 space-y-5 lg:order-1 lg:col-span-5">
          <form
            onSubmit={handleSaveProfile}
            className="min-w-0 space-y-3 overflow-hidden rounded-2xl border border-[#ECEDEF] bg-white p-4 sm:p-5"
          >
          <h2 className="font-display text-base font-extrabold text-[#111318]">
            Saved Shipping Details
          </h2>
          <p className="text-xs text-zinc-500">
            Auto-fills your checkout form automatically.
          </p>

          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-700">
              Full Name
            </label>
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="min-h-[42px] w-full rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3 text-base text-[#111318] focus:border-[#0F294A] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-700">
              WhatsApp Mobile (10 digits)
            </label>
            <input
              type="tel"
              value={editPhone}
              onChange={(e) =>
                setEditPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
              }
              className="min-h-[42px] w-full rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3 text-base text-[#111318] focus:border-[#0F294A] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-700">
              Street Address
            </label>
            <input
              type="text"
              value={editAddress}
              onChange={(e) => setEditAddress(e.target.value)}
              placeholder="House / Flat, Street, Landmark"
              className="min-h-[42px] w-full rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3 text-base text-[#111318] focus:border-[#0F294A] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="min-w-0">
              <label className="mb-1 block text-xs font-semibold text-zinc-700">
                City
              </label>
              <input
                type="text"
                value={editCity}
                onChange={(e) => setEditCity(e.target.value)}
                className="min-h-[42px] w-full min-w-0 rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3 text-base text-[#111318] focus:border-[#0F294A] focus:bg-white focus:outline-none"
              />
            </div>
            <div className="min-w-0">
              <label className="mb-1 block text-xs font-semibold text-zinc-700">
                PIN Code
              </label>
              <input
                type="text"
                maxLength={6}
                value={editPincode}
                onChange={(e) =>
                  setEditPincode(e.target.value.replace(/\D/g, ""))
                }
                className="min-h-[42px] w-full min-w-0 rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3 text-base text-[#111318] focus:border-[#0F294A] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="min-w-0">
            <label className="mb-1 block text-xs font-semibold text-zinc-700">
              State
            </label>
            <select
              value={editState}
              onChange={(e) => setEditState(e.target.value)}
              className="min-h-[42px] w-full max-w-full min-w-0 rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3 text-base text-[#111318] focus:border-[#0F294A] focus:bg-white focus:outline-none"
            >
              {INDIAN_STATES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="min-h-[44px] w-full rounded-xl bg-[#0F294A] text-xs font-bold text-white hover:bg-[#091B33] disabled:opacity-50"
          >
            {savingProfile ? "Saving..." : "Save Shipping Profile"}
          </button>
        </form>

        {/* Change Password Card */}
        <form
          onSubmit={handleChangePassword}
          className="space-y-3 rounded-2xl border border-[#ECEDEF] bg-white p-4 sm:p-5"
        >
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-[#0F294A]" />
            <h2 className="font-display text-base font-extrabold text-[#111318]">
              Change Password
            </h2>
          </div>
          <p className="text-xs text-zinc-500">
            Replace your temporary password or update your login password anytime.
          </p>

          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-700">
              New Password (min 6 characters)
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter new private password"
              className="min-h-[42px] w-full rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3 text-base text-[#111318] focus:border-[#0F294A] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-700">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="min-h-[42px] w-full rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3 text-base text-[#111318] focus:border-[#0F294A] focus:bg-white focus:outline-none"
            />
          </div>

          {passwordMsg && (
            <p
              className={`rounded-xl px-3 py-2 text-xs font-bold ${
                passwordMsg.ok
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-red-50 text-red-700"
              }`}
            >
              {passwordMsg.text}
            </p>
          )}

          <button
            type="submit"
            disabled={updatingPassword}
            className="min-h-[44px] w-full rounded-xl border border-[#0F294A] bg-white text-xs font-extrabold text-[#0F294A] transition hover:bg-[#0F294A] hover:text-white disabled:opacity-50"
          >
            {updatingPassword ? "Updating Password..." : "Update Password"}
          </button>
        </form>
      </div>

        {/* My Orders History & Live Shipment Tracking */}
        <section
          id="orders"
          className="order-1 min-w-0 space-y-3 lg:order-2 lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-[#111318]">
              <Package className="h-4 w-4 text-[#0F294A]" />
              My Orders &amp; Tracking ({orders.length})
            </h2>
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={refreshingOrders}
                onClick={async () => {
                  setRefreshingOrders(true);
                  await refreshData();
                  setRefreshingOrders(false);
                  showToast("Order statuses refreshed");
                }}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-[#ECEDEF] bg-white px-2.5 text-[11px] font-bold text-[#0F294A] hover:bg-[#F4F5F7] disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${
                    refreshingOrders ? "animate-spin" : ""
                  }`}
                />
                <span>{refreshingOrders ? "Syncing..." : "Refresh Status"}</span>
              </button>
              <Link
                href="/products"
                className="text-xs font-bold text-[#0F294A] hover:underline"
              >
                Shop More →
              </Link>
            </div>
          </div>

          {orders.length === 0 ? (
            <div className="rounded-2xl border border-[#ECEDEF] bg-white p-8 text-center">
              <p className="font-display text-sm font-bold text-[#111318]">
                No orders yet
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Your confirmed WhatsApp / UPI orders and live courier tracking will appear here.
              </p>
              <Link
                href="/products"
                className="mt-4 inline-flex min-h-[40px] items-center rounded-xl bg-[#0F294A] px-4 text-xs font-bold text-white"
              >
                Browse Mods
              </Link>
            </div>
          ) : (
            <div className="space-y-3.5">
              {orders.map((order) => {
                const payHref = buildWhatsAppUrl(
                  `Hi ${storeConfig.brandName}, checking payment/dispatch for Order ${order.orderNumber} (Total: ${formatInr(order.totalInr)}).`
                );
                const stepIdx = Math.max(
                  0,
                  ORDER_STEPS.indexOf(order.status)
                );
                const trackHref = buildCourierTrackingUrl(
                  order.courierName,
                  order.trackingNumber,
                  order.trackingUrl
                );

                return (
                  <div
                    key={order.id}
                    className="min-w-0 space-y-3 overflow-hidden rounded-2xl border border-[#ECEDEF] bg-white p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="tabular-nums font-display text-sm font-extrabold text-[#0F294A]">
                          {order.orderNumber}
                        </span>
                        <span className="ml-2 text-[11px] text-zinc-500">
                          {new Date(order.createdAt).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            order.paymentStatus === "PAID"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-800"
                          }`}
                        >
                          {order.paymentStatus === "PAID"
                            ? "Payment Verified"
                            : "Payment Pending on WhatsApp"}
                        </span>
                        <span className="rounded-full bg-[#0F294A] px-2.5 py-0.5 text-[10px] font-bold text-white">
                          {order.status}
                        </span>
                      </div>
                    </div>

                    {/* 4-Step Order Progress Bar */}
                    <div className="grid grid-cols-4 gap-1.5 rounded-xl bg-[#F4F5F7] p-2">
                      {ORDER_STEPS.map((st, idx) => {
                        const completed = idx <= stepIdx;
                        const isCurrent = idx === stepIdx;
                        return (
                          <div key={st} className="space-y-1 text-center">
                            <div
                              className={`h-1.5 w-full rounded-full transition ${
                                completed ? "bg-[#0F294A]" : "bg-zinc-300"
                              }`}
                            />
                            <span
                              className={`block truncate text-[10px] ${
                                isCurrent
                                  ? "font-extrabold text-[#0F294A]"
                                  : completed
                                  ? "font-bold text-zinc-700"
                                  : "font-medium text-zinc-400"
                              }`}
                            >
                              {st}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    <p className="text-xs text-zinc-700">
                      {order.items
                        .map((i) => `${i.qty}× ${i.name} (${i.variantLabel})`)
                        .join(", ")}
                    </p>

                    {/* Courier & Live Tracking Info Card */}
                    {order.courierName || order.trackingNumber || trackHref ? (
                      <div className="flex flex-col gap-2.5 rounded-xl border border-[#0F294A]/20 bg-[#F4F7FC] p-3 text-xs sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0 space-y-0.5">
                          <p className="flex items-center gap-1.5 font-bold text-[#0F294A]">
                            <Truck className="h-3.5 w-3.5 shrink-0" />
                            <span>
                              {order.courierName || "Courier Assigned"}
                            </span>
                          </p>
                          {order.trackingNumber && (
                            <p className="flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-700">
                              <span>Tracking / AWB:</span>
                              <code className="rounded bg-white px-1.5 py-0.5 font-mono font-extrabold text-[#111318]">
                                {order.trackingNumber}
                              </code>
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard?.writeText(
                                    order.trackingNumber || ""
                                  );
                                  showToast("Tracking number copied");
                                }}
                                className="inline-flex items-center gap-0.5 font-bold text-[#0F294A] hover:underline"
                              >
                                <Copy className="h-3 w-3" /> Copy
                              </button>
                            </p>
                          )}
                        </div>

                        {trackHref && (
                          <a
                            href={trackHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[36px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#0F294A] px-3 text-xs font-bold text-white hover:bg-[#091B33]"
                          >
                            <span>Track Shipment</span>
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    ) : (
                      <p className="rounded-xl bg-[#F4F5F7] px-3 py-2 text-[11px] text-zinc-500">
                        Courier service &amp; tracking ID will appear here once Admin updates dispatch details.
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#ECEDEF] pt-2.5">
                      <span className="tabular-nums text-sm font-extrabold text-[#111318]">
                        {formatInr(order.totalInr)}
                      </span>

                      <a
                        href={payHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        <span>
                          {order.paymentStatus === "PAID"
                            ? "Help via WhatsApp"
                            : "Pay via WhatsApp"}
                        </span>
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
