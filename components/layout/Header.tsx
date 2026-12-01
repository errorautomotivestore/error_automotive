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
    setIsFilterOpen,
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
    <header className="sticky top-0 z-40 border-b border-[#ECEDEF] bg-white/95 text-[#111318] backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-3 sm:px-6">
        {/* Brand Logo (Crisp Midnight Track crest directly on white header) */}
        <Link
          href="/"
          className="flex min-h-[44px] shrink-0 items-center gap-2 pr-1"
          aria-label={storeConfig.brandName}
        >
          <img
            src="/logo-navy.png"
            alt={storeConfig.brandName}
            className="h-10 w-auto object-contain sm:h-11"
          />
          <div className="leading-none">
            <span className="block font-display text-sm font-extrabold tracking-tight text-[#111318] sm:text-base">
              ERROR
            </span>
            <span className="block text-[9px] font-bold tracking-[0.2em] text-[#0F294A] uppercase sm:text-[10px]">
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
              className="min-h-[40px] w-full rounded-full border border-[#ECEDEF] bg-[#F4F5F7] pr-9 pl-10 text-base text-[#111318] placeholder:text-zinc-500 focus:border-[#0F294A]/40 focus:bg-white focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-zinc-400 hover:text-[#111318]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Right Compact Controls */}
        <div className="flex items-center gap-1.5 sm:gap-3">
          <Link
            href="/products"
            className="hidden min-h-[40px] items-center rounded-full px-3 text-xs font-semibold text-zinc-700 transition hover:bg-[#F4F5F7] hover:text-[#111318] md:inline-flex"
          >
            Shop All
          </Link>

          <Link
            href="/account"
            aria-label={user ? "My Account" : "Sign In"}
            className="relative flex h-10 w-10 items-center justify-center rounded-full bg-[#F4F5F7] text-[#111318] transition hover:bg-zinc-200 md:w-auto md:gap-1.5 md:px-3"
          >
            <User className="h-4 w-4" />
            <span className="hidden text-xs font-semibold md:inline">
              {user ? "Account" : "Sign In"}
            </span>
            {user && (
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white md:static md:h-2 md:w-2 md:ring-0" />
            )}
          </Link>

          {isAdmin && (
            <Link
              href="/admin"
              className="hidden min-h-[40px] items-center rounded-full px-3 text-xs font-bold text-[#0F294A] transition hover:bg-[#F4F5F7] sm:inline-flex"
            >
              Admin
            </Link>
          )}

          {/* Mobile Search Icon Button (keeps header ultra-slim at 1 row!) */}
          <button
            type="button"
            onClick={() => setMobileSearchOpen((prev) => !prev)}
            aria-label="Toggle search"
            aria-expanded={mobileSearchOpen}
            className={`flex h-10 w-10 items-center justify-center rounded-full transition md:hidden ${mobileSearchOpen || searchQuery
              ? "bg-[#0F294A] text-white"
              : "bg-[#F4F5F7] text-[#111318] hover:bg-zinc-200"
              }`}
          >
            {mobileSearchOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Search className="h-4 w-4" />
            )}
          </button>

          {/* Bag Button with Badge (Mobile + Desktop) */}
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            aria-label={`Open shopping bag with ${totalItems} items`}
            className="relative flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#F4F5F7] px-3 text-xs font-bold text-[#111318] transition hover:bg-zinc-200 md:bg-[#0F294A] md:px-4 md:text-white md:hover:bg-[#091B33]"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden md:inline">Bag</span>
            <span className="tabular-nums flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#0F294A] px-1 text-[10px] font-bold text-white md:bg-white md:text-[#0F294A]">
              {totalItems}
            </span>
          </button>

          {/* Mobile Menu Trigger */}
          <button
            type="button"
            onClick={() => setIsFilterOpen(true)}
            aria-label="Open categories and filters"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#111318] transition hover:bg-[#F4F5F7] md:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Expandable Mobile Search Bar (shown only when Search icon is tapped or active query exists) */}
      {(mobileSearchOpen || searchQuery.length > 0) && (
        <div className="border-t border-[#ECEDEF] bg-white px-3 py-2 md:hidden">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              ref={mobileInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search products or SKU..."
              className="min-h-[42px] w-full rounded-full border border-[#ECEDEF] bg-[#F4F5F7] pr-10 pl-10 text-base text-[#111318] placeholder:text-zinc-500 focus:border-[#0F294A]/40 focus:bg-white focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear mobile search"
                className="absolute top-1/2 right-1.5 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-zinc-400 hover:text-[#111318]"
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
