"use client";

import React from "react";
import { usePathname, useRouter } from "next/navigation";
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
          <p className="mb-2 text-xs font-bold tracking-wider text-zinc-500 uppercase">
            Sort Products
          </p>
          <select
            aria-label="Sort products"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="min-h-[44px] w-full rounded border border-[#D4D4D8] bg-white px-3 text-base font-medium text-[#18181B] focus:border-[#18181B] focus:outline-none"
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
          className={`flex min-h-[46px] w-full items-center justify-between rounded border px-4 text-sm font-bold transition ${
            flashOnly
              ? "border-[#0F294A] bg-[#0F294A] text-white"
              : "border-[#D4D4D8] bg-white text-[#18181B]"
          }`}
        >
          <span>On Sale / Flash Drops Only</span>
          <span className="text-xs uppercase">{flashOnly ? "ON" : "OFF"}</span>
        </button>

        {/* Categories */}
        <div>
          <p className="mb-2 text-xs font-bold tracking-wider text-zinc-500 uppercase">
            Categories
          </p>
          <div className="grid grid-cols-1 gap-2">
            <button
              type="button"
              onClick={() => selectCategory("all")}
              className={`flex min-h-[44px] items-center justify-between rounded border px-3.5 text-left text-sm font-semibold ${
                selectedCategorySlug === "all"
                  ? "border-[#18181B] bg-[#18181B] text-white"
                  : "border-[#E4E4E7] bg-[#F4F4F2] text-[#18181B]"
              }`}
            >
              <span>All Products</span>
              <span className="tabular-nums text-xs opacity-75">
                {products.length}
              </span>
            </button>

            {categories.map((cat) => {
              const count = products.filter((p) => p.categorySlug === cat.slug).length;
              const active = selectedCategorySlug === cat.slug;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => selectCategory(cat.slug)}
                  className={`flex min-h-[44px] items-center justify-between rounded border px-3.5 text-left text-sm font-semibold transition ${
                    active
                      ? "border-[#18181B] bg-[#18181B] text-white"
                      : "border-[#E4E4E7] bg-[#F4F4F2] text-[#18181B] hover:border-zinc-400"
                  }`}
                >
                  <span>{cat.name}</span>
                  <span className="tabular-nums text-xs opacity-75">{count}</span>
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
          className="flex min-h-[44px] w-full items-center justify-center rounded border border-[#D4D4D8] bg-white text-xs font-bold text-[#18181B] hover:bg-zinc-100"
        >
          Reset All Filters
        </button>
      </div>
    </ResponsiveSheet>
  );
}
