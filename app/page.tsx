"use client";

import React, { useMemo } from "react";
import { Flame } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { CatalogBrowser } from "@/components/store/CatalogBrowser";
import { FlashCountdown } from "@/components/store/FlashCountdown";
import { ProductCard } from "@/components/store/ProductCard";
import { StoryHighlightsStrip } from "@/components/store/StoryHighlightsStrip";

export default function HomePage() {
  const { products, setFlashOnly, setSelectedCategorySlug } = useStore();

  const flashDeals = useMemo(
    () => products.filter((p) => p.isFlashDeal),
    [products]
  );

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-3 pt-3 pb-10 sm:space-y-8 sm:px-6 sm:pt-4">
      {/* 1. Admin-Controlled Offer & Drop Story Highlights */}
      <StoryHighlightsStrip />

      {/* 2. Compact Full-Bleed Overlay Hero */}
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

      {/* 3. Trending Drops Carousel */}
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
            {flashDeals.map((product, idx) => (
              <div
                key={product.id}
                className="w-[46%] min-w-[160px] max-w-[240px] shrink-0 snap-start sm:w-[230px]"
              >
                <ProductCard product={product} compact priority={idx < 3} />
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
