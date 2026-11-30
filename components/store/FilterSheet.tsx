"use client";

import React from "react";
import { usePathname, useRouter } from "next/navigation";
import { Flame, RotateCcw } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { ResponsiveSheet } from "@/components/ui/ResponsiveSheet";
import { SortOption } from "@/lib/types";

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "featured", label: "Featured" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "discount", label: "Biggest Discount" },
];

export function FilterSheet() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    categories,
    products,
    isFilterOpen,
    setIsFilterOpen,
    selectedCategorySlug,
    setSelectedCategorySlug,
    sortBy,
    setSortBy,
    flashOnly,
    setFlashOnly,
    setSearchQuery,
  } = useStore();

  const selectCategory = (slug: string) => {
    setSelectedCategorySlug(slug);
    setIsFilterOpen(false);
    if (pathname.startsWith("/products/")) {
      router.push(slug === "all" ? "/products" : `/products?category=${slug}`);
      return;
    }
    if (pathname === "/products") {
      router.replace(slug === "all" ? "/products" : `/products?category=${slug}`);
      return;
    }
    if (pathname !== "/") {
      router.push(slug === "all" ? "/products" : `/products?category=${slug}`);
      return;
    }
    document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <ResponsiveSheet
      open={isFilterOpen}
      onClose={() => setIsFilterOpen(false)}
      title="Categories & Sort"
      subtitle="Browse modification & performance lines"
      desktopMode="drawer"
    >
      <div className="space-y-5">
        {/* Sort */}
        <div>
          <p className="mb-2 text-xs font-bold tracking-wider text-slate-400 uppercase">
            Sort Products
          </p>
          <select
            aria-label="Sort products"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="min-h-[44px] w-full rounded-xl border border-[#222834] bg-[#090B0E] px-3 text-base font-medium text-white focus:border-[#EF4444] focus:outline-none"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Flash Deal Toggle */}
        <button
          type="button"
          onClick={() => {
            setFlashOnly(!flashOnly);
            setIsFilterOpen(false);
          }}
          className={`flex min-h-[48px] w-full items-center justify-between rounded-xl border px-4 text-sm font-bold transition ${
            flashOnly
              ? "border-[#EF4444] bg-[#EF4444]/15 text-[#EF4444]"
              : "border-[#222834] bg-[#090B0E] text-slate-200"
          }`}
        >
          <span className="flex items-center gap-2">
            <Flame className="h-4 w-4 text-[#F59E0B]" />
            On Sale / Flash Drops Only
          </span>
          <span className="text-xs uppercase">{flashOnly ? "ON" : "OFF"}</span>
        </button>

        {/* Categories */}
        <div>
          <p className="mb-2 text-xs font-bold tracking-wider text-slate-400 uppercase">
            Categories
          </p>
          <div className="grid grid-cols-1 gap-2">
            <button
              type="button"
              onClick={() => selectCategory("all")}
              className={`flex min-h-[44px] items-center justify-between rounded-xl border px-3.5 text-left text-sm font-semibold ${
                selectedCategorySlug === "all"
                  ? "border-[#EF4444] bg-[#EF4444]/15 text-white"
                  : "border-[#222834] bg-[#090B0E] text-slate-300"
              }`}
            >
              <span>All Products</span>
              <span className="tabular-nums text-xs text-slate-400">
                {products.length}
              </span>
            </button>

            {categories.map((cat) => {
              const count = products.filter((p) => p.categorySlug === cat.slug).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => selectCategory(cat.slug)}
                  className={`flex min-h-[44px] items-center justify-between rounded-xl border px-3.5 text-left text-sm font-semibold transition ${
                    selectedCategorySlug === cat.slug
                      ? "border-[#EF4444] bg-[#EF4444]/15 text-white"
                      : "border-[#222834] bg-[#090B0E] text-slate-300 hover:border-slate-600"
                  }`}
                >
                  <span>{cat.name}</span>
                  <span className="tabular-nums text-xs text-slate-400">{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setSelectedCategorySlug("all");
            setSortBy("featured");
            setFlashOnly(false);
            setSearchQuery("");
            setIsFilterOpen(false);
          }}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#222834] bg-[#090B0E] text-xs font-bold text-slate-300 hover:text-white"
        >
          <RotateCcw className="h-4 w-4" />
          <span>Reset All Filters</span>
        </button>
      </div>
    </ResponsiveSheet>
  );
}
