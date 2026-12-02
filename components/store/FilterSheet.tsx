"use client";

import React, { useMemo } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { ResponsiveSheet } from "@/components/ui/ResponsiveSheet";
import { SortOption } from "@/lib/types";

const SORT_OPTIONS: { value: SortOption; label: string; desc: string }[] = [
  { value: "featured", label: "Featured", desc: "Popular street & track mods first" },
  { value: "price-asc", label: "Price: Low to High", desc: "Budget upgrades first" },
  { value: "price-desc", label: "Price: High to Low", desc: "Flagship builds first" },
  { value: "discount", label: "Biggest Discount", desc: "Highest savings % off MRP" },
];

const PRICE_RANGES: { value: number | null; label: string }[] = [
  { value: null, label: "All Prices" },
  { value: 2500, label: "Under ₹2,500" },
  { value: 5000, label: "Under ₹5,000" },
  { value: 10000, label: "Under ₹10,000" },
];

export function FilterSheet() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    categories,
    products,
    isFilterOpen,
    setIsFilterOpen,
    filterSheetMode,
    selectedCategorySlug,
    setSelectedCategorySlug,
    sortBy,
    setSortBy,
    flashOnly,
    setFlashOnly,
    inStockOnly,
    setInStockOnly,
    maxPriceInr,
    setMaxPriceInr,
    searchQuery,
    resetAllFilters,
  } = useStore();

  const matchingCount = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategorySlug !== "all" && p.categorySlug !== selectedCategorySlug)
        return false;
      if (flashOnly && !p.isFlashDeal) return false;
      if (inStockOnly && (!p.inStock || p.stockCount <= 0)) return false;
      if (maxPriceInr !== null && p.salePriceInr > maxPriceInr) return false;
      if (q) {
        const hay = [p.name, p.sku, p.category, p.description]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).length;
  }, [
    products,
    selectedCategorySlug,
    flashOnly,
    inStockOnly,
    maxPriceInr,
    searchQuery,
  ]);

  const selectCategory = (slug: string) => {
    setSelectedCategorySlug(slug);
    if (pathname === "/products") {
      router.replace(slug === "all" ? "/products" : `/products?category=${slug}`, {
        scroll: false,
      });
    } else if (pathname.startsWith("/category/")) {
      router.replace(slug === "all" ? "/products" : `/category/${slug}`, {
        scroll: false,
      });
    }
  };

  if (filterSheetMode === "sort") {
    return (
      <ResponsiveSheet
        open={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        title="Sort By"
        subtitle="Order products your way"
        desktopMode="drawer"
      >
        <div className="space-y-2.5">
          {SORT_OPTIONS.map((opt) => {
            const active = sortBy === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setSortBy(opt.value);
                  setIsFilterOpen(false);
                }}
                className={`flex min-h-[54px] w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition ${
                  active
                    ? "border-[#0F294A] bg-sky-50/70 text-[#0F294A]"
                    : "border-[#ECEDEF] bg-[#F4F5F7] text-[#111318] hover:bg-zinc-200/70"
                }`}
              >
                <div>
                  <p className="text-sm font-bold">{opt.label}</p>
                  <p className="text-[11px] opacity-75">{opt.desc}</p>
                </div>
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                    active
                      ? "border-[#0F294A] bg-[#0F294A] text-white"
                      : "border-zinc-300 bg-white"
                  }`}
                >
                  {active && <Check className="h-3 w-3 stroke-[3]" />}
                </span>
              </button>
            );
          })}
        </div>
      </ResponsiveSheet>
    );
  }

  return (
    <ResponsiveSheet
      open={isFilterOpen}
      onClose={() => setIsFilterOpen(false)}
      title="Filter Products"
      subtitle="Price range, availability, offers & category"
      desktopMode="drawer"
      footer={
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => {
              resetAllFilters();
              setIsFilterOpen(false);
            }}
            className="flex min-h-[44px] items-center justify-center rounded-xl border border-[#ECEDEF] bg-white text-xs font-bold text-[#111318] hover:bg-zinc-100"
          >
            Clear All
          </button>
          <button
            type="button"
            onClick={() => setIsFilterOpen(false)}
            className="flex min-h-[44px] items-center justify-center rounded-xl bg-[#0F294A] text-xs font-extrabold text-white hover:bg-[#091B33]"
          >
            Show {matchingCount} Product{matchingCount === 1 ? "" : "s"}
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* 1. Price Range */}
        <div>
          <p className="mb-2 text-xs font-bold tracking-wider text-zinc-500 uppercase">
            Price Range
          </p>
          <div className="grid grid-cols-2 gap-2">
            {PRICE_RANGES.map((r) => {
              const active = maxPriceInr === r.value;
              return (
                <button
                  key={String(r.value)}
                  type="button"
                  onClick={() => setMaxPriceInr(r.value)}
                  className={`min-h-[42px] rounded-xl border px-3 text-xs font-bold transition ${
                    active
                      ? "border-[#0F294A] bg-[#0F294A] text-white"
                      : "border-[#ECEDEF] bg-[#F4F5F7] text-[#111318] hover:bg-zinc-200"
                  }`}
                >
                  {r.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Availability & Offers */}
        <div>
          <p className="mb-2 text-xs font-bold tracking-wider text-zinc-500 uppercase">
            Availability &amp; Offers
          </p>
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setInStockOnly(!inStockOnly)}
              className={`flex min-h-[44px] w-full items-center justify-between rounded-xl border px-3.5 text-xs font-bold transition ${
                inStockOnly
                  ? "border-[#0F294A] bg-[#0F294A] text-white"
                  : "border-[#ECEDEF] bg-[#F4F5F7] text-[#111318]"
              }`}
            >
              <span>In Stock Only (24H Dispatch)</span>
              <span>{inStockOnly ? "ON" : "OFF"}</span>
            </button>

            <button
              type="button"
              onClick={() => setFlashOnly(!flashOnly)}
              className={`flex min-h-[44px] w-full items-center justify-between rounded-xl border px-3.5 text-xs font-bold transition ${
                flashOnly
                  ? "border-[#0F294A] bg-[#0F294A] text-white"
                  : "border-[#ECEDEF] bg-[#F4F5F7] text-[#111318]"
              }`}
            >
              <span>On Sale / Trending Drops Only</span>
              <span>{flashOnly ? "ON" : "OFF"}</span>
            </button>
          </div>
        </div>

        {/* 3. Categories */}
        <div>
          <p className="mb-2 text-xs font-bold tracking-wider text-zinc-500 uppercase">
            Category
          </p>
          <div className="grid grid-cols-1 gap-2">
            <button
              type="button"
              onClick={() => selectCategory("all")}
              className={`flex min-h-[44px] items-center justify-between rounded-xl border px-3.5 text-left text-xs font-bold transition ${
                selectedCategorySlug === "all"
                  ? "border-[#0F294A] bg-[#0F294A] text-white"
                  : "border-[#ECEDEF] bg-[#F4F5F7] text-[#111318]"
              }`}
            >
              <span>All Products</span>
              <span className="tabular-nums opacity-75">{products.length}</span>
            </button>

            {categories.map((cat) => {
              const count = products.filter(
                (p) => p.categorySlug === cat.slug
              ).length;
              const active = selectedCategorySlug === cat.slug;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => selectCategory(cat.slug)}
                  className={`flex min-h-[44px] items-center justify-between rounded-xl border px-3.5 text-left text-xs font-bold transition ${
                    active
                      ? "border-[#0F294A] bg-[#0F294A] text-white"
                      : "border-[#ECEDEF] bg-[#F4F5F7] text-[#111318] hover:bg-zinc-200"
                  }`}
                >
                  <span className="truncate">{cat.name}</span>
                  <span className="tabular-nums ml-2 shrink-0 opacity-75">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </ResponsiveSheet>
  );
}
