"use client";

import React, { useEffect, useMemo } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useStore } from "@/components/providers/StoreProvider";
import { ProductCard } from "@/components/store/ProductCard";
import { SortOption } from "@/lib/types";

interface CatalogBrowserProps {
  initialCategorySlug?: string;
  showCategoryStrip?: boolean;
  syncUrl?: boolean;
}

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
    searchQuery,
    selectedCategorySlug,
    sortBy,
    flashOnly,
    setSelectedCategorySlug,
    setSortBy,
    setFlashOnly,
    setSearchQuery,
    setIsFilterOpen,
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
  }, [products, selectedCategorySlug, flashOnly, searchQuery, sortBy]);

  return (
    <div id="catalog" className="space-y-4">
      {/* Sticky D2C Pill/Text Filter Strip */}
      {showCategoryStrip && (
        <div className="sticky top-[56px] z-30 -mx-3 border-y border-[#ECEDEF] bg-white/95 px-3 py-2 backdrop-blur-md sm:-mx-6 sm:px-6">
          <div className="flex gap-2 overflow-x-auto scrollbar-none">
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
        </div>
      )}

      {/* Header & Clean Sort Controls */}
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

        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <select
            aria-label="Sort products"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="min-h-[40px] min-w-0 flex-1 rounded-full border border-[#ECEDEF] bg-[#F4F5F7] px-3.5 text-base font-medium text-[#111318] focus:border-[#0F294A] focus:bg-white focus:outline-none sm:flex-none"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="discount">Biggest Discount</option>
          </select>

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

          <button
            type="button"
            onClick={() => setIsFilterOpen(true)}
            className="min-h-[40px] rounded-full border border-[#ECEDEF] bg-[#F4F5F7] px-3.5 text-xs font-semibold text-[#111318] hover:bg-zinc-200 md:hidden"
          >
            Categories
          </button>
        </div>
      </div>

      {/* Active filter pills */}
      {(selectedCategorySlug !== "all" || flashOnly || searchQuery) && (
        <div className="flex flex-wrap items-center gap-2">
          {activeCategory && (
            <button
              type="button"
              onClick={() => handleCategorySelect("all")}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded border border-[#0F294A]/30 bg-sky-50 px-2.5 text-xs font-semibold text-[#0F294A]"
            >
              <span>{activeCategory.name}</span>
              <span aria-hidden="true">×</span>
            </button>
          )}
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded border border-[#D4D4D8] bg-white px-2.5 text-xs font-semibold text-[#18181B]"
            >
              <span>&ldquo;{searchQuery}&rdquo;</span>
              <span aria-hidden="true">×</span>
            </button>
          )}
        </div>
      )}

      {/* Product Grid */}
      {filteredAndSortedProducts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-md border border-[#E4E4E7] bg-white px-4 py-14 text-center">
          <p className="font-display text-base font-bold text-[#18181B]">
            No products matched your filter
          </p>
          <p className="mt-1 max-w-md text-xs text-zinc-500">
            Clear your search query or switch back to All Products to browse the full catalog.
          </p>
          <button
            type="button"
            onClick={() => {
              handleCategorySelect("all");
              setSortBy("featured");
              setFlashOnly(false);
              setSearchQuery("");
            }}
            className="mt-4 inline-flex min-h-[44px] items-center rounded bg-[#0F294A] px-5 text-xs font-bold text-white hover:bg-[#091B33]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4 lg:gap-6">
          {filteredAndSortedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
