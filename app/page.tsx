"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  ArrowRight,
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
    <div className="mx-auto max-w-7xl space-y-7 px-3 pt-0 pb-10 sm:space-y-10 sm:px-6 sm:pt-4">
      {/* 1. Borderless Edge-to-Edge Storefront Hero */}
      <section className="-mx-3 overflow-hidden bg-[#090B0E] sm:mx-0 sm:rounded-2xl">
        <div className="flex flex-col lg:grid lg:grid-cols-12">
          {/* Full Storefront Image (Edge-to-Edge, No Box Border) */}
          <div className="relative order-1 aspect-[4/3] w-full overflow-hidden bg-[#090B0E] lg:order-2 lg:col-span-7 lg:aspect-auto lg:min-h-[410px]">
            <img
              src="/hero-storefront.jpg"
              alt="ERROR AUTOMOTIVE performance and modification garage storefront"
              className="h-full w-full object-cover object-center"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#090B0E] to-transparent lg:hidden" />
            <div className="pointer-events-none hidden lg:block lg:absolute lg:inset-y-0 lg:left-0 lg:w-28 lg:bg-gradient-to-r lg:from-[#090B0E] lg:to-transparent" />
          </div>

          {/* Seamless Copy & CTAs */}
          <div className="order-2 flex flex-col justify-center px-4 pt-2 pb-3 sm:px-6 lg:order-1 lg:col-span-5 lg:py-10 lg:pr-8 lg:pl-2">
            <h1 className="font-display text-xl font-extrabold tracking-tight text-white sm:text-3xl lg:text-4xl lg:leading-[1.15]">
              Street &amp; Performance Mods
            </h1>
            <p className="mt-2 hidden text-sm leading-relaxed text-slate-400 lg:block">
              Body kits, smoke tail lamps, cold air intakes, exhaust tips, caliper covers, crystal gear knobs &amp; audio upgrades.
            </p>

            <div className="mt-3 flex lg:mt-6">
              <a
                href="#catalog"
                onClick={() => {
                  setSelectedCategorySlug("all");
                  setFlashOnly(false);
                }}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-[#EF4444]/35 bg-[#EF4444]/15 px-5 text-xs font-bold text-[#EF4444] backdrop-blur-sm transition hover:bg-[#EF4444]/25 lg:w-auto lg:px-7"
              >
                <span>Shop Mods</span>
                <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Borderless Horizontal Trust Strip */}
      <section aria-label="Store Highlights">
        <div className="flex gap-5 overflow-x-auto py-1 snap-x snap-mandatory scrollbar-none md:grid md:grid-cols-4 md:gap-4">
          {[
            { icon: Truck, title: "24H Dispatch" },
            { icon: ShieldCheck, title: "COD & UPI" },
            { icon: Wrench, title: "Plug & Play" },
            { icon: MessageCircle, title: "WhatsApp Help", href: whatsappSupport },
          ].map((item) => {
            const Icon = item.icon;
            const inner = (
              <div className="flex min-h-[38px] shrink-0 snap-start items-center gap-2 md:justify-center">
                <Icon className="h-4 w-4 shrink-0 text-[#EF4444]" />
                <span className="whitespace-nowrap text-xs font-semibold text-slate-200">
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
                  className="shrink-0 snap-start hover:opacity-80"
                >
                  {inner}
                </a>
              );
            }
            return (
              <div key={item.title} className="shrink-0 snap-start">
                {inner}
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Borderless Visual Category Rail */}
      <section id="categories" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-white sm:text-xl">
            Categories
          </h2>
          <Link
            href="/products"
            className="inline-flex min-h-[40px] items-center px-1 text-xs font-semibold text-[#EF4444] hover:underline"
          >
            View All →
          </Link>
        </div>

        <div className="flex gap-3 overflow-x-auto pb-1 snap-x snap-mandatory scrollbar-none">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/products?category=${cat.slug}`}
              className="group w-[132px] shrink-0 snap-start text-left sm:w-[168px]"
            >
              <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#0E1116]">
                <img
                  src={cat.image}
                  alt={cat.name}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
              </div>
              <div className="pt-2">
                <p className="truncate font-display text-xs font-bold text-white transition group-hover:text-[#EF4444]">
                  {cat.shortName}
                </p>
                <p className="mt-0.5 hidden truncate text-[10px] text-slate-400 sm:block">
                  {cat.description}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 4. Borderless Flash Deals Carousel */}
      {flashDeals.length > 0 && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-[#EF4444] sm:h-5 sm:w-5" />
              <h2 className="font-display text-base font-bold text-white sm:text-xl">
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

      {/* 5. Sticky Category Filter Strip + Borderless Product Grid */}
      <CatalogBrowser showCategoryStrip />
    </div>
  );
}
