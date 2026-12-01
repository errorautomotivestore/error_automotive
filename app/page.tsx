"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { Flame } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { CatalogBrowser } from "@/components/store/CatalogBrowser";
import { FlashCountdown } from "@/components/store/FlashCountdown";
import { ProductCard } from "@/components/store/ProductCard";

export default function HomePage() {
  const { categories, products, setFlashOnly, setSelectedCategorySlug } =
    useStore();

  const flashDeals = useMemo(
    () => products.filter((p) => p.isFlashDeal),
    [products]
  );

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-3 pt-2.5 pb-10 sm:space-y-8 sm:px-6 sm:pt-4">
      {/* 1. Modern D2C Category Story-Strip */}
      <section aria-label="Shop by Category">
        <div className="flex gap-3.5 overflow-x-auto pb-2 snap-x snap-mandatory scrollbar-none sm:gap-5">
          {categories.map((cat, idx) => (
            <Link
              key={cat.id}
              href={`/products?category=${cat.slug}`}
              className="group flex w-[66px] shrink-0 snap-start flex-col items-center gap-1.5 sm:w-[78px]"
            >
              <div
                className={`h-14 w-14 rounded-full p-[2px] transition sm:h-16 sm:w-16 ${idx === 0
                  ? "border-2 border-[#0F294A]"
                  : "border border-[#D9DCE2] group-hover:border-[#0F294A]"
                  }`}
              >
                <div className="h-full w-full overflow-hidden rounded-full bg-[#151A22]">
                  <img
                    src={cat.image}
                    alt={cat.name}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                </div>
              </div>
              <span className="w-full truncate text-center text-[11px] font-semibold text-[#111318] transition group-hover:text-[#0F294A] sm:text-xs">
                {cat.shortName}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* 2. Compact Full-Bleed Overlay Hero (Products stay visible above the fold!) */}
      <section aria-label="Featured Storefront Hero">
        <div className="relative h-[215px] overflow-hidden rounded-2xl bg-[#0E1624] sm:h-[300px] lg:h-[370px]">
          <img
            src="/hero-storefront.jpg"
            alt="Error Automotive performance and modification garage storefront"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />

          <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3 sm:inset-x-7 sm:bottom-6">
            <div className="max-w-xl">
              <p className="text-[11px] font-semibold tracking-wide text-sky-300 sm:text-xs">
                Prepaid UPI on WhatsApp &bull; Plug &amp; Play &bull; 24H Dispatch
              </p>
              <h1 className="mt-0.5 font-display text-xl leading-tight font-extrabold tracking-tight text-white sm:text-3xl lg:text-4xl">
                Street &amp; Performance Mods
              </h1>
              <p className="mt-1.5 hidden text-xs leading-relaxed text-zinc-200 sm:block lg:text-sm">
                Body kits, smoke tail lamps, cold air intakes, exhaust tips, caliper covers &amp; audio upgrades.
              </p>
            </div>

            <a
              href="#catalog"
              onClick={() => {
                setSelectedCategorySlug("all");
                setFlashOnly(false);
              }}
              className="inline-flex min-h-[42px] shrink-0 items-center justify-center rounded-lg bg-[#0F294A] px-4 text-xs font-bold tracking-wide text-white shadow-lg transition hover:bg-[#091B33] sm:min-h-[44px] sm:px-6 sm:text-sm"
            >
              Shop All
            </a>
          </div>
        </div>
      </section>

      {/* 3. Flash Deals & Trending Carousel (Immediate Above-the-Fold Grid) */}
      {flashDeals.length > 0 && (
        <section className="space-y-3 pt-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-[#0F294A] sm:h-5 sm:w-5" />
              <h2 className="font-display text-base font-extrabold tracking-tight text-[#111318] sm:text-xl">
                Trending Drops
              </h2>
            </div>
            <FlashCountdown endsAt={flashDeals[0]?.flashDealEndsAt} />
          </div>

          <div className="flex gap-3 overflow-x-auto pb-1 snap-x snap-mandatory scrollbar-none sm:gap-4">
            {flashDeals.map((product) => (
              <div
                key={product.id}
                className="w-[46%] min-w-[160px] max-w-[240px] shrink-0 snap-start sm:w-[230px]"
              >
                <ProductCard product={product} compact />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4. Sticky Filter Strip + Clean 2-Column Product Grid */}
      <CatalogBrowser showCategoryStrip />
    </div>
  );
}
