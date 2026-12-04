"use client";

import React, { useEffect, useMemo } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowUpDown, MessageCircle, Package, SlidersHorizontal, X } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { ProductCard } from "@/components/store/ProductCard";
import { buildWhatsAppUrl, formatInr, storeConfig } from "@/lib/store-config";
import { SortOption } from "@/lib/types";

interface CatalogBrowserProps {
  initialCategorySlug?: string;
  showCategoryStrip?: boolean;
  syncUrl?: boolean;
}

const SORT_LABELS: Record<SortOption, string> = {
  featured: "Featured",
  "price-asc": "Low → High",
  "price-desc": "High → Low",
  discount: "Discount",
};

export function CatalogBrowser({
  initialCategorySlug,
  showCategoryStrip = true,
  syncUrl = false,
}: CatalogBrowserProps) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    categories,
    products,
    catalogLoading,
    searchQuery,
    selectedCategorySlug,
    sortBy,
    flashOnly,
    inStockOnly,
    maxPriceInr,
    setSelectedCategorySlug,
    setSortBy,
    setFlashOnly,
    setInStockOnly,
    setMaxPriceInr,
    setSearchQuery,
    openFilterSheet,
    resetAllFilters,
  } = useStore();

  useEffect(() => {
    if (initialCategorySlug) {
      setSelectedCategorySlug(initialCategorySlug);
    }
  }, [initialCategorySlug, setSelectedCategorySlug]);

  const activeCategory = useMemo(
    () => categories.find((c) => c.slug === selectedCategorySlug) || null,
    [categories, selectedCategorySlug]
  );

  const activeFilterCount =
    (selectedCategorySlug !== "all" ? 1 : 0) +
    (maxPriceInr !== null ? 1 : 0) +
    (inStockOnly ? 1 : 0) +
    (flashOnly ? 1 : 0);

  const handleCategorySelect = (slug: string) => {
    setSelectedCategorySlug(slug);
    if (syncUrl) {
      if (pathname === "/products") {
        router.replace(slug === "all" ? "/products" : `/products?category=${slug}`, {
          scroll: false,
        });
      } else if (pathname.startsWith("/category/")) {
        router.replace(slug === "all" ? "/products" : `/category/${slug}`, {
          scroll: false,
        });
      }
    }
  };

  const filteredAndSortedProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = products.filter((product) => {
      if (
        selectedCategorySlug !== "all" &&
        product.categorySlug !== selectedCategorySlug
      ) {
        return false;
      }

      if (flashOnly && !product.isFlashDeal) {
        return false;
      }

      if (inStockOnly && (!product.inStock || product.stockCount <= 0)) {
        return false;
      }

      if (maxPriceInr !== null && product.salePriceInr > maxPriceInr) {
        return false;
      }

      if (q) {
        const haystack = [
          product.name,
          product.sku,
          product.category,
          product.description,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    const list = [...filtered];
    if (sortBy === "price-asc") {
      list.sort((a, b) => a.salePriceInr - b.salePriceInr);
    } else if (sortBy === "price-desc") {
      list.sort((a, b) => b.salePriceInr - a.salePriceInr);
    } else if (sortBy === "discount") {
      list.sort((a, b) => {
        const discA = (a.mrpInr - a.salePriceInr) / Math.max(1, a.mrpInr);
        const discB = (b.mrpInr - b.salePriceInr) / Math.max(1, b.mrpInr);
        return discB - discA;
      });
    }
    return list;
  }, [
    products,
    selectedCategorySlug,
    flashOnly,
    inStockOnly,
    maxPriceInr,
    searchQuery,
    sortBy,
  ]);

  return (
    <div id="catalog" className="space-y-4">
      {/* Option 1: Sticky Category Pills + Split Sort | Filter Bar */}
      {showCategoryStrip && (
        <div className="sticky top-[56px] z-30 -mx-3 border-y border-[#ECEDEF] bg-white/95 backdrop-blur-md sm:-mx-6">
          {/* Category Pills */}
          <div className="flex gap-2 overflow-x-auto px-3 py-2 scrollbar-none sm:px-6">
            <button
              type="button"
              onClick={() => handleCategorySelect("all")}
              className={`min-h-[36px] shrink-0 rounded-full px-3.5 text-xs transition ${
                selectedCategorySlug === "all"
                  ? "bg-[#0F294A] font-bold text-white"
                  : "bg-[#F4F5F7] font-medium text-zinc-700 hover:bg-zinc-200 hover:text-[#111318]"
              }`}
            >
              All Mods
            </button>

            {categories.map((cat) => {
              const active = selectedCategorySlug === cat.slug;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategorySelect(cat.slug)}
                  className={`min-h-[36px] shrink-0 rounded-full px-3.5 text-xs transition ${
                    active
                      ? "bg-[#0F294A] font-bold text-white"
                      : "bg-[#F4F5F7] font-medium text-zinc-700 hover:bg-zinc-200 hover:text-[#111318]"
                  }`}
                >
                  {cat.shortName}
                </button>
              );
            })}
          </div>

          {/* Mobile 50/50 Split Sort | Filter Sticky Bar (Myntra/Ajio style) */}
          <div className="grid grid-cols-2 divide-x divide-[#ECEDEF] border-t border-[#ECEDEF] md:hidden">
            <button
              type="button"
              onClick={() => openFilterSheet("sort")}
              className="flex min-h-[42px] items-center justify-center gap-1.5 text-xs font-bold text-[#111318] active:bg-[#F4F5F7]"
            >
              <ArrowUpDown className="h-3.5 w-3.5 text-zinc-500" />
              <span>Sort: {SORT_LABELS[sortBy]}</span>
            </button>

            <button
              type="button"
              onClick={() => openFilterSheet("filter")}
              className="flex min-h-[42px] items-center justify-center gap-1.5 text-xs font-bold text-[#0F294A] active:bg-[#F4F5F7]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="tabular-nums flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#0F294A] px-1 text-[10px] font-bold text-white">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Title, Item Count & Desktop Filter/Sort Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
        <div>
          <h2 className="font-display text-lg font-extrabold tracking-tight text-[#111318] sm:text-2xl">
            {activeCategory ? activeCategory.name : "All Street & Performance Mods"}
          </h2>
          <p className="text-xs text-zinc-500">
            <span className="tabular-nums font-semibold text-[#111318]">
              {filteredAndSortedProducts.length}
            </span>{" "}
            products
          </p>
        </div>

        {/* Desktop Filter & Sort Bar */}
        <div className="hidden items-center gap-2 md:flex">
          <button
            type="button"
            onClick={() => openFilterSheet("filter")}
            className="flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#ECEDEF] bg-[#F4F5F7] px-4 text-xs font-bold text-[#111318] transition hover:bg-zinc-200"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#0F294A]" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="tabular-nums flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#0F294A] px-1 text-[10px] font-bold text-white">
                {activeFilterCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setInStockOnly(!inStockOnly)}
            className={`min-h-[40px] rounded-full border px-3.5 text-xs font-semibold transition ${
              inStockOnly
                ? "border-[#0F294A] bg-[#0F294A] text-white"
                : "border-[#ECEDEF] bg-[#F4F5F7] text-[#111318] hover:bg-zinc-200"
            }`}
          >
            In Stock
          </button>

          <button
            type="button"
            onClick={() => setFlashOnly(!flashOnly)}
            className={`min-h-[40px] rounded-full border px-3.5 text-xs font-semibold transition ${
              flashOnly
                ? "border-[#0F294A] bg-[#0F294A] text-white"
                : "border-[#ECEDEF] bg-[#F4F5F7] text-[#111318] hover:bg-zinc-200"
            }`}
          >
            On Sale
          </button>

          <select
            aria-label="Sort products"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="min-h-[40px] rounded-full border border-[#ECEDEF] bg-[#F4F5F7] px-3.5 text-base font-semibold text-[#111318] focus:border-[#0F294A] focus:bg-white focus:outline-none"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="discount">Biggest Discount</option>
          </select>
        </div>
      </div>

      {/* Removable Active Filter Chips */}
      {(activeFilterCount > 0 || searchQuery) && (
        <div className="flex flex-wrap items-center gap-2">
          {activeCategory && (
            <button
              type="button"
              onClick={() => handleCategorySelect("all")}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-full border border-[#0F294A]/25 bg-sky-50 px-3 text-xs font-bold text-[#0F294A]"
            >
              <span>{activeCategory.shortName}</span>
              <X className="h-3 w-3" />
            </button>
          )}
          {maxPriceInr !== null && (
            <button
              type="button"
              onClick={() => setMaxPriceInr(null)}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-full border border-[#0F294A]/25 bg-sky-50 px-3 text-xs font-bold text-[#0F294A]"
            >
              <span>Under {formatInr(maxPriceInr)}</span>
              <X className="h-3 w-3" />
            </button>
          )}
          {inStockOnly && (
            <button
              type="button"
              onClick={() => setInStockOnly(false)}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-full border border-[#0F294A]/25 bg-sky-50 px-3 text-xs font-bold text-[#0F294A]"
            >
              <span>In Stock Only</span>
              <X className="h-3 w-3" />
            </button>
          )}
          {flashOnly && (
            <button
              type="button"
              onClick={() => setFlashOnly(false)}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-full border border-[#0F294A]/25 bg-sky-50 px-3 text-xs font-bold text-[#0F294A]"
            >
              <span>On Sale</span>
              <X className="h-3 w-3" />
            </button>
          )}
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-full border border-[#ECEDEF] bg-[#F4F5F7] px-3 text-xs font-bold text-[#111318]"
            >
              <span>&ldquo;{searchQuery}&rdquo;</span>
              <X className="h-3 w-3" />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              resetAllFilters();
              if (syncUrl && pathname === "/products") {
                router.replace("/products", { scroll: false });
              }
            }}
            className="text-xs font-bold text-zinc-500 underline hover:text-[#111318]"
          >
            Clear All
          </button>
        </div>
      )}

      {/* Product Grid */}
      {catalogLoading && products.length === 0 ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4 lg:gap-6">
          {[0, 1, 2, 3].map((slot) => (
            <div
              key={slot}
              className="aspect-[4/5] animate-pulse rounded-2xl border border-[#ECEDEF] bg-white p-3"
            >
              <div className="h-[64%] w-full rounded-xl bg-[#F4F5F7]" />
              <div className="mt-3 h-3 w-3/4 rounded bg-[#F4F5F7]" />
              <div className="mt-2 h-3 w-1/2 rounded bg-[#F4F5F7]" />
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-[#ECEDEF] bg-white px-4 py-14 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#F4F5F7] text-[#0F294A]">
            <Package className="h-6 w-6" />
          </div>
          <p className="font-display text-base font-bold text-[#111318]">
            New drops &amp; catalog coming soon
          </p>
          <p className="mt-1 max-w-md text-xs text-zinc-500">
            We are stocking fresh street &amp; performance upgrades right now. Message us directly on WhatsApp for enquiries or bookings.
          </p>
          <a
            href={buildWhatsAppUrl(
              `Hi ${storeConfig.brandName}, I would like to enquire about available mods & parts.`
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-600 px-5 text-xs font-bold text-white hover:bg-emerald-700"
          >
            <MessageCircle className="h-4 w-4" />
            <span>Chat on WhatsApp</span>
          </a>
        </div>
      ) : filteredAndSortedProducts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-[#ECEDEF] bg-white px-4 py-14 text-center">
          <p className="font-display text-base font-bold text-[#111318]">
            No products matched your filter
          </p>
          <p className="mt-1 max-w-md text-xs text-zinc-500">
            Adjust your price range or clear active filters to browse the full catalog.
          </p>
          <button
            type="button"
            onClick={() => {
              resetAllFilters();
              if (syncUrl && pathname === "/products") {
                router.replace("/products", { scroll: false });
              }
            }}
            className="mt-4 inline-flex min-h-[44px] items-center rounded-xl bg-[#0F294A] px-5 text-xs font-bold text-white hover:bg-[#091B33]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4 lg:gap-6">
          {filteredAndSortedProducts.map((product, idx) => (
            <ProductCard
              key={product.id}
              product={product}
              priority={idx < 4}
            />
          ))}
        </div>
      )}
    </div>
  );
}
