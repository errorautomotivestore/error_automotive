"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, Search, ShoppingBag, X } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { storeConfig } from "@/lib/store-config";

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    searchQuery,
    setSearchQuery,
    totalItems,
    setIsCartOpen,
    setIsFilterOpen,
  } = useStore();

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    if (pathname !== "/" && pathname !== "/products") {
      router.push("/products");
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#2A3039] bg-[#1C2127] text-white">
      <div className="mx-auto flex max-w-7xl items-center gap-2.5 px-3 py-2 sm:gap-4 sm:px-6">
        {/* Brand Logo */}
        <Link
          href="/"
          className="flex min-h-[44px] shrink-0 items-center gap-2.5 pr-1"
          aria-label={storeConfig.brandName}
        >
          <img
            src="/logo.png"
            alt={storeConfig.brandName}
            className="h-10 w-10 object-contain sm:h-11 sm:w-11"
          />
          <div className="leading-none">
            <span className="block font-display text-sm font-extrabold tracking-wider text-white sm:text-base">
              ERROR
            </span>
            <span className="block text-[9px] font-bold tracking-[0.22em] text-[#7DD3FC] uppercase sm:text-[10px]">
              AUTOMOTIVE
            </span>
          </div>
        </Link>

        {/* Instant Live Search (Desktop & Tablet) */}
        <div className="hidden flex-1 md:block">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search products or SKU..."
              className="min-h-[42px] w-full rounded bg-[#272D35] pr-10 pl-10 text-base text-white placeholder:text-zinc-400 focus:outline-none focus:ring-1 focus:ring-white/30"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-2 flex h-9 w-9 -translate-y-1/2 items-center justify-center text-zinc-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Right Controls */}
        <div className="ml-auto flex items-center gap-1 sm:gap-3">
          <Link
            href="/products"
            className="hidden min-h-[44px] items-center px-2.5 text-xs font-medium tracking-wide text-zinc-200 transition hover:text-white md:inline-flex"
          >
            Catalog
          </Link>

          <Link
            href="/admin"
            className="hidden min-h-[44px] items-center px-2.5 text-xs font-medium tracking-wide text-zinc-400 transition hover:text-white sm:inline-flex"
          >
            Admin
          </Link>

          {/* Clean Minimal Mobile Menu Trigger */}
          <button
            type="button"
            onClick={() => setIsFilterOpen(true)}
            aria-label="Open categories and filters"
            className="flex h-11 w-11 items-center justify-center rounded text-zinc-200 transition hover:text-white md:hidden"
          >
            <Menu className="h-6 w-6" />
          </button>

          {/* Desktop Flat Cart Trigger */}
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="relative hidden min-h-[40px] items-center gap-2 rounded bg-[#0F294A] px-4 text-xs font-bold text-white transition hover:bg-[#091B33] md:inline-flex"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Cart</span>
            <span className="tabular-nums">({totalItems})</span>
          </button>
        </div>
      </div>

      {/* Mobile Search Bar */}
      <div className="px-3 pb-2.5 md:hidden">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search products or SKU..."
            className="min-h-[42px] w-full rounded bg-[#272D35] pr-10 pl-9 text-base text-white placeholder:text-zinc-400 focus:outline-none focus:ring-1 focus:ring-white/30"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear mobile search"
              className="absolute top-1/2 right-1.5 flex h-9 w-9 -translate-y-1/2 items-center justify-center text-zinc-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
