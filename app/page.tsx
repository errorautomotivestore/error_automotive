"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  Flame,
  MessageCircle,
  ShieldCheck,
  Truck,
  Wrench,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { CatalogBrowser } from "@/components/store/CatalogBrowser";
import { FlashCountdown } from "@/components/store/FlashCountdown";
import { ProductCard } from "@/components/store/ProductCard";
import { buildWhatsAppUrl, storeConfig } from "@/lib/store-config";

export default function HomePage() {
  const { categories, products, setFlashOnly, setSelectedCategorySlug } =
    useStore();

  const flashDeals = useMemo(
    () => products.filter((p) => p.isFlashDeal),
    [products]
  );

  const whatsappSupport = buildWhatsAppUrl(
    `Hi ${storeConfig.brandName}, I want to know more about your performance and styling accessories.`
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-3 pt-0 pb-10 sm:space-y-10 sm:px-6 sm:pt-4">
      {/* 1. Theme B Hero (Clean Concrete + Flat Solid D2C CTA) */}
      <section className="-mx-3 overflow-hidden bg-white sm:mx-0 sm:rounded-md sm:border sm:border-[#E4E4E7]">
        <div className="flex flex-col lg:grid lg:grid-cols-12">
          {/* Full Storefront Image */}
          <div className="relative order-1 aspect-[4/3] w-full overflow-hidden bg-[#1C2127] lg:order-2 lg:col-span-7 lg:aspect-auto lg:min-h-[400px]">
            <img
              src="/hero-storefront.jpg"
              alt="Error Automotive performance and modification garage storefront"
              className="h-full w-full object-cover object-center"
            />
          </div>

          {/* Copy & Single Flat D2C CTA */}
          <div className="order-2 flex flex-col justify-center bg-white px-4 py-4 sm:p-6 lg:order-1 lg:col-span-5 lg:p-10">
            <h1 className="font-display text-xl font-extrabold tracking-tight text-[#18181B] sm:text-3xl lg:text-4xl lg:leading-[1.15]">
              Street &amp; Performance Mods
            </h1>
            <p className="mt-2 hidden text-sm leading-relaxed text-zinc-600 lg:block">
              Body kits, smoke tail lamps, cold air intakes, exhaust tips, caliper covers, crystal gear knobs &amp; audio upgrades.
            </p>

            <div className="mt-3 flex lg:mt-6">
              <a
                href="#catalog"
                onClick={() => {
                  setSelectedCategorySlug("all");
                  setFlashOnly(false);
                }}
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded bg-[#DC2626] px-6 text-xs font-bold tracking-wide text-white transition hover:bg-[#B91C1C] lg:w-auto lg:px-8"
              >
                Shop Mods
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Horizontal Trust Carousel (Crisp Light Cards) */}
      <section aria-label="Store Highlights">
        <div className="flex gap-2.5 overflow-x-auto py-1 snap-x snap-mandatory scrollbar-none md:grid md:grid-cols-4 md:gap-4">
          {[
            { icon: Truck, title: "24H Dispatch" },
            { icon: ShieldCheck, title: "COD & UPI" },
            { icon: Wrench, title: "Plug & Play" },
            { icon: MessageCircle, title: "WhatsApp Help", href: whatsappSupport },
          ].map((item) => {
            const Icon = item.icon;
            const pill = (
              <div className="flex min-h-[42px] shrink-0 snap-start items-center gap-2 rounded bg-white px-3.5 py-2 border border-[#E4E4E7] md:justify-center">
                <Icon className="h-4 w-4 shrink-0 text-[#DC2626]" />
                <span className="whitespace-nowrap text-xs font-semibold text-[#18181B]">
                  {item.title}
                </span>
              </div>
            );

            if (item.href) {
              return (
                <a
                  key={item.title}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 snap-start hover:opacity-85"
                >
                  {pill}
                </a>
              );
            }
            return (
              <div key={item.title} className="shrink-0 snap-start">
                {pill}
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Visual Category Rail */}
      <section id="categories" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-[#18181B] sm:text-xl">
            Categories
          </h2>
          <Link
            href="/products"
            className="inline-flex min-h-[40px] items-center px-1 text-xs font-semibold text-[#DC2626] hover:underline"
          >
            View All
          </Link>
        </div>

        <div className="flex gap-3 overflow-x-auto pb-1 snap-x snap-mandatory scrollbar-none">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/products?category=${cat.slug}`}
              className="group w-[132px] shrink-0 snap-start overflow-hidden rounded-md bg-white border border-[#E4E4E7] text-left transition hover:border-zinc-400 sm:w-[168px]"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#111419]">
                <img
                  src={cat.image}
                  alt={cat.name}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
              </div>
              <div className="p-2.5">
                <p className="truncate font-display text-xs font-bold text-[#18181B] transition group-hover:text-[#DC2626]">
                  {cat.shortName}
                </p>
                <p className="mt-0.5 hidden truncate text-[10px] text-zinc-500 sm:block">
                  {cat.description}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 4. Flash Deals Carousel */}
      {flashDeals.length > 0 && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-[#DC2626] sm:h-5 sm:w-5" />
              <h2 className="font-display text-base font-bold text-[#18181B] sm:text-xl">
                Flash Deals
              </h2>
            </div>
            <FlashCountdown endsAt={flashDeals[0]?.flashDealEndsAt} />
          </div>

          <div className="flex gap-3 overflow-x-auto pb-1 snap-x snap-mandatory scrollbar-none">
            {flashDeals.map((product) => (
              <div
                key={product.id}
                className="w-[46%] min-w-[164px] max-w-[250px] shrink-0 snap-start sm:w-[235px]"
              >
                <ProductCard product={product} compact />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 5. Sticky Category Filter Strip + Product Grid */}
      <CatalogBrowser showCategoryStrip />
    </div>
  );
}
