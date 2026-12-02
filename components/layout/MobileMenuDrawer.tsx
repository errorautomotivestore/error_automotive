"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import {
  ChevronRight,
  Layers,
  LogIn,
  LogOut,
  MessageCircle,
  Package,
  ShieldCheck,
  ShoppingBag,
  Truck,
  UserCheck,
  X,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { buildWhatsAppUrl, formatInr, storeConfig } from "@/lib/store-config";

export function MobileMenuDrawer() {
  const {
    user,
    profile,
    isAdmin,
    isMenuOpen,
    setIsMenuOpen,
    setIsCartOpen,
    categories,
    products,
    orders,
    totalItems,
    totalInr,
    signOut,
  } = useStore();

  useEffect(() => {
    if (!isMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [isMenuOpen, setIsMenuOpen]);

  if (!isMenuOpen) return null;

  const waHref = buildWhatsAppUrl(
    `Hi ${storeConfig.brandName}, I want help with an order or accessory.`
  );

  return (
    <div
      className="fixed inset-0 z-50 flex"
      role="dialog"
      aria-modal="true"
      aria-label="Store Menu"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
        onClick={() => setIsMenuOpen(false)}
      />

      {/* Left Sliding Window */}
      <aside className="relative z-10 flex h-full w-[84%] max-w-[340px] flex-col bg-white text-[#111318] shadow-2xl">
        {/* Top Black Brand Header */}
        <div className="flex h-14 shrink-0 items-center justify-between bg-[#0B0D11] px-4 text-white">
          <Link
            href="/"
            onClick={() => setIsMenuOpen(false)}
            className="flex items-center gap-2.5"
          >
            <img
              src="/logo.png"
              alt={storeConfig.brandName}
              className="h-9 w-auto object-contain"
            />
            <div className="leading-none">
              <span className="block font-display text-sm font-extrabold tracking-wide text-white">
                ERROR
              </span>
              <span className="block text-[9px] font-bold tracking-[0.2em] text-[#7DD3FC] uppercase">
                AUTOMOTIVE
              </span>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setIsMenuOpen(false)}
            aria-label="Close navigation menu"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Stacked Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4">
          {/* 1. Login / Account Section */}
          <div className="space-y-2">
            <p className="text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
              Account
            </p>
            {user ? (
              <div className="space-y-2 rounded-2xl border border-[#ECEDEF] bg-[#F4F5F7] p-3">
                <Link
                  href="/account"
                  onClick={() => setIsMenuOpen(false)}
                  className="flex items-center justify-between gap-2"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0F294A] text-white">
                      <UserCheck className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[#111318]">
                        {profile?.fullName || "Verified Account"}
                      </p>
                      <p className="truncate text-[11px] text-zinc-500">
                        {user.email}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-zinc-400" />
                </Link>

                <div className="flex gap-2 pt-1">
                  {isAdmin && (
                    <Link
                      href="/admin"
                      onClick={() => setIsMenuOpen(false)}
                      className="flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0F294A] px-2 text-xs font-bold text-white"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>Admin</span>
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      await signOut();
                      setIsMenuOpen(false);
                    }}
                    className="flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#ECEDEF] bg-white px-2 text-xs font-semibold text-zinc-700"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            ) : (
              <Link
                href="/account"
                onClick={() => setIsMenuOpen(false)}
                className="flex min-h-[48px] items-center justify-between rounded-2xl bg-[#0F294A] px-4 text-white shadow-xs"
              >
                <span className="flex items-center gap-2.5 text-xs font-bold">
                  <LogIn className="h-4 w-4" />
                  <span>Login / My Orders</span>
                </span>
                <ChevronRight className="h-4 w-4" />
              </Link>
            )}
          </div>

          {/* 2. Orders Tracking & Cart Row */}
          <div className="space-y-2">
            <p className="text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
              Orders &amp; Bag
            </p>
            <Link
              href="/account#orders"
              onClick={() => setIsMenuOpen(false)}
              className="flex min-h-[48px] w-full items-center justify-between rounded-2xl border border-[#ECEDEF] bg-[#F4F5F7] px-3.5 text-left transition hover:bg-zinc-200"
            >
              <span className="flex items-center gap-2.5 text-xs font-bold text-[#111318]">
                <Truck className="h-4 w-4 text-[#0F294A]" />
                <span>My Orders &amp; Tracking</span>
              </span>
              <span className="flex items-center gap-1.5 text-xs font-extrabold text-[#0F294A]">
                {user ? (
                  <span className="tabular-nums rounded-full bg-white px-2 py-0.5 text-[11px]">
                    {orders.length}
                  </span>
                ) : (
                  <span className="text-[11px] font-semibold text-zinc-500">
                    Sign In
                  </span>
                )}
                <ChevronRight className="h-4 w-4 text-zinc-400" />
              </span>
            </Link>

            <button
              type="button"
              onClick={() => {
                setIsMenuOpen(false);
                setIsCartOpen(true);
              }}
              className="flex min-h-[48px] w-full items-center justify-between rounded-2xl border border-[#ECEDEF] bg-[#F4F5F7] px-3.5 text-left transition hover:bg-zinc-200"
            >
              <span className="flex items-center gap-2.5 text-xs font-bold text-[#111318]">
                <ShoppingBag className="h-4 w-4 text-[#0F294A]" />
                <span>Shopping Cart ({totalItems})</span>
              </span>
              <span className="tabular-nums text-xs font-extrabold text-[#0F294A]">
                {totalItems > 0 ? formatInr(totalInr) : "Empty"}
              </span>
            </button>
          </div>

          {/* 3. Stacked Categories */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
                <Layers className="h-3.5 w-3.5" />
                Categories
              </p>
              <Link
                href="/products"
                onClick={() => setIsMenuOpen(false)}
                className="text-[11px] font-bold text-[#0F294A]"
              >
                View All
              </Link>
            </div>

            <div className="flex flex-col divide-y divide-[#ECEDEF] overflow-hidden rounded-2xl border border-[#ECEDEF] bg-white">
              <Link
                href="/products"
                onClick={() => setIsMenuOpen(false)}
                className="flex min-h-[44px] items-center justify-between px-3.5 text-xs font-bold text-[#111318] hover:bg-[#F4F5F7]"
              >
                <span className="flex items-center gap-2">
                  <Package className="h-4 w-4 text-[#0F294A]" />
                  <span>All Street &amp; Performance Mods</span>
                </span>
                <span className="tabular-nums text-[11px] text-zinc-500">
                  {products.length}
                </span>
              </Link>

              {categories.map((cat) => {
                const count = products.filter(
                  (p) => p.categorySlug === cat.slug
                ).length;
                return (
                  <Link
                    key={cat.id}
                    href={`/products?category=${cat.slug}`}
                    onClick={() => setIsMenuOpen(false)}
                    className="flex min-h-[44px] items-center justify-between px-3.5 text-xs font-semibold text-zinc-800 hover:bg-[#F4F5F7]"
                  >
                    <span className="truncate">{cat.name}</span>
                    <span className="flex shrink-0 items-center gap-1.5 text-[11px] text-zinc-400">
                      <span className="tabular-nums">{count}</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>

        {/* Sticky Bottom Support Bar */}
        <div className="border-t border-[#ECEDEF] bg-[#F4F5F7] p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white hover:bg-emerald-700"
          >
            <MessageCircle className="h-4 w-4" />
            <span>WhatsApp Order Desk ({storeConfig.phoneDisplay})</span>
          </a>
        </div>
      </aside>
    </div>
  );
}
