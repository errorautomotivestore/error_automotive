"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Grid2x2, Search, ShieldCheck, ShoppingBag, X } from "lucide-react";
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
    <header className="sticky top-0 z-40 bg-[#090B0E]/95 backdrop-blur-md">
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
            <span className="block text-[9px] font-bold tracking-[0.22em] text-[#EF4444] uppercase sm:text-[10px]">
              AUTOMOTIVE
            </span>
          </div>
        </Link>

        {/* Instant Live Search (Desktop & Tablet) */}
        <div className="hidden flex-1 md:block">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search products or SKU (e.g. Splitter, Tail Lamp, ERR-KIT-001)..."
              className="min-h-[44px] w-full rounded-xl bg-[#141820] pr-10 pl-10 text-base text-white placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-[#EF4444]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Right Controls */}
        <div className="ml-auto flex items-center gap-2">
          <Link
            href="/products"
            className="hidden min-h-[44px] items-center gap-1.5 rounded-xl bg-[#141820] px-3.5 text-xs font-semibold text-slate-200 transition hover:bg-[#1C222D] hover:text-white md:inline-flex"
          >
            <Grid2x2 className="h-4 w-4 text-[#F59E0B]" />
            <span>Catalog</span>
          </Link>

          <button
            type="button"
            onClick={() => setIsFilterOpen(true)}
            className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#141820] px-3.5 text-xs font-semibold text-slate-200 transition hover:bg-[#1C222D] md:hidden"
          >
            <Grid2x2 className="h-4 w-4 text-[#F59E0B]" />
            <span>Categories</span>
          </button>

          <Link
            href="/admin"
            className="hidden min-h-[44px] items-center gap-1.5 rounded-xl bg-[#141820] px-3.5 text-xs font-semibold text-slate-300 transition hover:bg-[#1C222D] hover:text-white sm:inline-flex"
          >
            <ShieldCheck className="h-4 w-4 text-[#EF4444]" />
            <span>Admin</span>
          </Link>

          {/* Desktop Cart Trigger */}
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="relative hidden min-h-[44px] items-center gap-2 rounded-xl bg-[#EF4444] px-4 text-xs font-bold text-white transition hover:bg-red-600 md:inline-flex"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Cart</span>
            <span className="tabular-nums rounded-full bg-black/30 px-2 py-0.5 text-[11px]">
              {totalItems}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Search Bar */}
      <div className="px-3 pb-2.5 md:hidden">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search products or SKU..."
            className="min-h-[44px] w-full rounded-xl bg-[#141820] pr-10 pl-9 text-base text-white placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-[#EF4444]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear mobile search"
              className="absolute top-1/2 right-1.5 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
