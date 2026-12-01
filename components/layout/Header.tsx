"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { storeConfig } from "@/lib/store-config";

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const mobileInputRef = useRef<HTMLInputElement | null>(null);

  const {
    user,
    isAdmin,
    searchQuery,
    setSearchQuery,
    totalItems,
    setIsCartOpen,
    setIsMenuOpen,
  } = useStore();

  useEffect(() => {
    if (mobileSearchOpen) {
      mobileInputRef.current?.focus();
    }
  }, [mobileSearchOpen]);

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    if (pathname !== "/" && pathname !== "/products") {
      router.push("/products");
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0B0D11] text-white">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-3 sm:px-6">
        {/* Brand Logo (Crisp white crest directly on black top bar) */}
        <Link
          href="/"
          className="flex min-h-[44px] shrink-0 items-center gap-2.5 pr-1"
          aria-label={storeConfig.brandName}
        >
          <img
            src="/logo.png"
            alt={storeConfig.brandName}
            className="h-10 w-auto object-contain sm:h-11"
          />
          <div className="leading-none">
            <span className="block font-display text-sm font-extrabold tracking-wider text-white sm:text-base">
              ERROR
            </span>
            <span className="block text-[9px] font-bold tracking-[0.2em] text-[#7DD3FC] uppercase sm:text-[10px]">
              AUTOMOTIVE
            </span>
          </div>
        </Link>

        {/* Instant Live Search (Desktop & Tablet) */}
        <div className="hidden max-w-md flex-1 md:block">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search mods, intakes, LEDs, SKU..."
              className="min-h-[40px] w-full rounded-full border border-white/15 bg-white/10 pr-9 pl-10 text-base text-white placeholder:text-zinc-400 focus:border-white/40 focus:bg-white/15 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-zinc-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Desktop Navigation */}
          <Link
            href="/products"
            className="hidden min-h-[40px] items-center rounded-full px-3 text-xs font-semibold text-zinc-200 transition hover:bg-white/10 hover:text-white md:inline-flex"
          >
            Shop All
          </Link>

          <Link
            href="/account"
            aria-label={user ? "My Account" : "Sign In"}
            className="relative hidden min-h-[40px] items-center gap-1.5 rounded-full bg-white/10 px-3 text-xs font-semibold text-white transition hover:bg-white/20 md:inline-flex"
          >
            <User className="h-4 w-4" />
            <span>{user ? "Account" : "Sign In"}</span>
            {user && (
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
            )}
          </Link>

          {isAdmin && (
            <Link
              href="/admin"
              className="hidden min-h-[40px] items-center rounded-full px-3 text-xs font-bold text-[#7DD3FC] transition hover:bg-white/10 md:inline-flex"
            >
              Admin
            </Link>
          )}

          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            aria-label={`Open shopping bag with ${totalItems} items`}
            className="hidden h-10 items-center justify-center gap-1.5 rounded-full bg-[#0F294A] px-4 text-xs font-bold text-white transition hover:bg-[#173A66] md:inline-flex"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Bag</span>
            <span className="tabular-nums flex h-5 min-w-[20px] items-center justify-center rounded-full bg-white px-1 text-[10px] font-bold text-[#0F294A]">
              {totalItems}
            </span>
          </button>

          {/* Mobile Controls: ONLY Search Icon + Left-Sliding Menu Icon */}
          <button
            type="button"
            onClick={() => setMobileSearchOpen((prev) => !prev)}
            aria-label="Toggle search"
            aria-expanded={mobileSearchOpen}
            className={`flex h-10 w-10 items-center justify-center rounded-full transition md:hidden ${
              mobileSearchOpen || searchQuery
                ? "bg-[#0F294A] text-white"
                : "bg-white/10 text-white hover:bg-white/20"
            }`}
          >
            {mobileSearchOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Search className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setIsMenuOpen(true)}
            aria-label="Open menu drawer"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 md:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Expandable Mobile Search Bar */}
      {(mobileSearchOpen || searchQuery.length > 0) && (
        <div className="border-t border-white/10 bg-[#12151B] px-3 py-2 md:hidden">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              ref={mobileInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search products or SKU..."
              className="min-h-[42px] w-full rounded-full border border-white/15 bg-white/10 pr-10 pl-10 text-base text-white placeholder:text-zinc-400 focus:border-white/40 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear mobile search"
                className="absolute top-1/2 right-1.5 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-zinc-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
