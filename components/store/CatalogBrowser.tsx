"use client";

import React, { useEffect, useMemo } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Flame, RotateCcw, SlidersHorizontal } from "lucide-react";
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
      {/* Sticky Borderless Category Filter Strip */}
      {showCategoryStrip && (
        <div className="sticky top-[121px] z-30 -mx-3 bg-[#090B0E]/95 px-3 py-2 backdrop-blur-md sm:-mx-6 sm:px-6 md:top-[64px]">
          <div className="flex gap-2 overflow-x-auto scrollbar-none">
            <button
              type="button"
              onClick={() => handleCategorySelect("all")}
              className={`min-h-[38px] shrink-0 rounded-md px-3 text-xs font-medium transition ${
                selectedCategorySlug === "all"
                  ? "bg-[#EF4444]/15 text-[#EF4444] border border-[#EF4444]/35"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              All Products
            </button>

            {categories.map((cat) => {
              const active = selectedCategorySlug === cat.slug;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategorySelect(cat.slug)}
                  className={`min-h-[38px] shrink-0 rounded-md px-3 text-xs font-medium transition ${
                    active
                      ? "bg-[#EF4444]/15 text-[#EF4444] border border-[#EF4444]/35"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Header & Sort Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
        <div>
          <h2 className="font-display text-lg font-bold text-white sm:text-2xl">
            {activeCategory ? activeCategory.name : "All Street & Performance Mods"}
          </h2>
          <p className="text-xs text-slate-400">
            <span className="tabular-nums font-semibold text-slate-200">
              {filteredAndSortedProducts.length}
            </span>{" "}
            products
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Sort products"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="min-h-[44px] rounded-md border border-white/10 bg-[#0E1116] px-3 text-base font-medium text-white focus:border-white/30 focus:outline-none"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="discount">Biggest Discount</option>
          </select>

          <button
            type="button"
            onClick={() => setFlashOnly(!flashOnly)}
            className={`flex min-h-[44px] items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition ${
              flashOnly
                ? "border-[#EF4444]/60 bg-[#EF4444]/15 text-[#EF4444]"
                : "border-white/10 bg-transparent text-slate-300 hover:text-white"
            }`}
          >
            <Flame className="h-3.5 w-3.5" />
            <span>On Sale</span>
          </button>

          <button
            type="button"
            onClick={() => setIsFilterOpen(true)}
            className="flex min-h-[44px] items-center gap-1.5 rounded-md border border-white/10 bg-transparent px-3 text-xs font-medium text-slate-200 hover:border-white/30 md:hidden"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Filter</span>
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
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md bg-[#EF4444]/15 px-2.5 text-xs font-semibold text-[#EF4444]"
            >
              <span>{activeCategory.name}</span>
              <span aria-hidden="true">×</span>
            </button>
          )}
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md bg-[#141820] px-2.5 text-xs font-semibold text-slate-200"
            >
              <span>&ldquo;{searchQuery}&rdquo;</span>
              <span aria-hidden="true">×</span>
            </button>
          )}
        </div>
      )}

      {/* Grid */}
      {filteredAndSortedProducts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl bg-[#11141B] px-4 py-14 text-center">
          <p className="font-display text-base font-bold text-white">
            No products matched your filter
          </p>
          <p className="mt-1 max-w-md text-xs text-slate-400">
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
            className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#EF4444] px-5 text-xs font-bold text-white"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Reset Filters</span>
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
