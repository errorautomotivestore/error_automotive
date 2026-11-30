"use client";

import React, { use, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ChevronRight,
  MapPin,
  MessageCircle,
  PackageCheck,
  ShieldAlert,
  ShoppingBag,
  Star,
  Truck,
  Video,
  Zap,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { FlashCountdown } from "@/components/store/FlashCountdown";
import { buildWhatsAppUrl, formatInr } from "@/lib/store-config";

function evaluatePincodeEta(pin: string): {
  valid: boolean;
  zone: string;
  etaText: string;
  codAvailable: boolean;
} | null {
  if (!/^\d{6}$/.test(pin)) return null;
  const firstDigit = pin[0];
  const prefix3 = pin.slice(0, 3);
  const metros = ["110", "400", "560", "600", "500", "700", "411", "380"];
  if (metros.includes(prefix3)) {
    return {
      valid: true,
      zone: "Metro Express Hub",
      etaText: "Estimated delivery in 2–3 business days (24H Dispatch)",
      codAvailable: true,
    };
  }
  if (["7", "8"].includes(firstDigit) && pin.startsWith("79")) {
    return {
      valid: true,
      zone: "North-East / Remote Zone",
      etaText: "Estimated delivery in 5–7 business days via Air Cargo",
      codAvailable: true,
    };
  }
  return {
    valid: true,
    zone: "Pan-India Surface/Air",
    etaText: "Estimated delivery in 3–5 business days (COD & UPI Eligible)",
    codAvailable: true,
  };
}

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const router = useRouter();
  const { products, addToCart } = useStore();

  const product = useMemo(
    () => products.find((p) => p.slug === slug) || null,
    [products, slug]
  );

  const [selectedVariantId, setSelectedVariantId] = useState<string>("");
  const [activeSlide, setActiveSlide] = useState(0);
  const [pincode, setPincode] = useState("");
  const [checkedPincode, setCheckedPincode] = useState("");
  const galleryRef = useRef<HTMLDivElement | null>(null);

  if (!product) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col items-center justify-center px-4 py-20 text-center">
        <p className="font-display text-2xl font-extrabold text-white">
          Product Not Found
        </p>
        <p className="mt-2 text-sm text-slate-400">
          This item may have sold out or its SKU was updated.
        </p>
        <Link
          href="/products"
          className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#EF4444] px-5 text-sm font-bold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Catalog
        </Link>
      </div>
    );
  }

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ||
    product.variants[0];

  const finalPrice =
    product.salePriceInr + (activeVariant?.priceDeltaInr || 0);
  const finalMrp = product.mrpInr + (activeVariant?.priceDeltaInr || 0);
  const discountPct = Math.max(
    0,
    Math.round(((finalMrp - finalPrice) / finalMrp) * 100)
  );

  const pincodeResult = checkedPincode
    ? evaluatePincodeEta(checkedPincode)
    : null;

  const waInquiryUrl = buildWhatsAppUrl(
    `Hi ERROR AUTOMOTIVE, I want to know more about ${product.name} (Category: ${product.category}).`
  );

  const scrollToSlide = (idx: number) => {
    setActiveSlide(idx);
    if (galleryRef.current) {
      const width = galleryRef.current.clientWidth;
      galleryRef.current.scrollTo({ left: width * idx, behavior: "smooth" });
    }
  };

  const handleGalleryScroll = () => {
    if (!galleryRef.current) return;
    const width = galleryRef.current.clientWidth || 1;
    const idx = Math.round(galleryRef.current.scrollLeft / width);
    setActiveSlide(idx);
  };

  const handleBuyNow = () => {
    addToCart(product, activeVariant?.label, finalPrice, false);
    router.push("/checkout");
  };

  const handlePincodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (/^\d{6}$/.test(pincode)) {
      setCheckedPincode(pincode);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-3 pt-4 pb-28 sm:px-6 sm:pt-6 md:pb-12">
      {/* Breadcrumb: Home / [Category] / [Product Name] */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <nav
          aria-label="Breadcrumb"
          className="flex min-w-0 items-center gap-1.5 text-xs text-slate-400"
        >
          <Link href="/" className="shrink-0 hover:text-white">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" />
          <Link
            href={`/products?category=${product.categorySlug}`}
            className="shrink-0 hover:text-white"
          >
            {product.category}
          </Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate font-semibold text-white">
            {product.name}
          </span>
        </nav>

        <span className="tabular-nums text-xs font-semibold text-slate-500">
          SKU: {product.sku}
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 lg:gap-10">
        {/* Left: Swipeable Multi-Image Gallery */}
        <div className="space-y-3 lg:col-span-6">
          <div className="relative overflow-hidden rounded-2xl border border-[#222834] bg-[#13171F]">
            <div
              ref={galleryRef}
              onScroll={handleGalleryScroll}
              className="flex snap-x snap-mandatory overflow-x-auto scrollbar-none"
            >
              {product.images.map((img, idx) => (
                <div
                  key={`${img}-${idx}`}
                  className="aspect-[4/3] w-full shrink-0 snap-center bg-[#0E1116]"
                >
                  <img
                    src={img}
                    alt={`${product.name} view ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </div>
              ))}
            </div>

            {discountPct > 0 && (
              <span className="tabular-nums absolute top-3 left-3 rounded-lg bg-[#EF4444] px-2.5 py-1 text-xs font-bold text-white shadow">
                -{discountPct}%
              </span>
            )}

            {product.isFlashDeal && (
              <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-lg bg-[#F59E0B] px-2.5 py-1 text-xs font-bold text-[#090B0E]">
                <Zap className="h-3.5 w-3.5 fill-current" /> FLASH
              </span>
            )}

            {product.images.length > 1 && (
              <div className="absolute right-0 bottom-3 left-0 flex justify-center gap-1.5">
                {product.images.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`View image ${idx + 1}`}
                    onClick={() => scrollToSlide(idx)}
                    className={`h-2 rounded-full transition-all ${
                      activeSlide === idx
                        ? "w-6 bg-[#EF4444]"
                        : "w-2 bg-slate-500/70"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          {product.images.length > 1 && (
            <div className="flex gap-2.5 overflow-x-auto pb-1 scrollbar-none">
              {product.images.map((img, idx) => (
                <button
                  key={`${img.slice(0, 24)}-thumb-${idx}`}
                  type="button"
                  onClick={() => scrollToSlide(idx)}
                  className={`h-16 w-20 shrink-0 overflow-hidden rounded-lg border transition ${
                    activeSlide === idx
                      ? "border-[#EF4444] ring-1 ring-[#EF4444]"
                      : "border-[#222834] opacity-70 hover:opacity-100"
                  }`}
                >
                  <img
                    src={img}
                    alt={`${product.name} thumbnail ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Product Info, Variants, Pincode Checker, Unboxing Callout */}
        <div className="space-y-5 lg:col-span-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/products?category=${product.categorySlug}`}
                className="rounded-md border border-[#222834] bg-[#13171F] px-2.5 py-1 text-[11px] font-bold text-slate-200 hover:border-[#F59E0B] hover:text-[#F59E0B]"
              >
                {product.category}
              </Link>
              <span className="tabular-nums inline-flex items-center gap-1 rounded-md border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-2.5 py-1 text-[11px] font-bold text-[#F59E0B]">
                <Star className="h-3.5 w-3.5 fill-current" />
                {product.rating.toFixed(1)} ({product.reviewCount} reviews)
              </span>
              {product.isFlashDeal && (
                <FlashCountdown endsAt={product.flashDealEndsAt} />
              )}
            </div>

            <h1 className="font-display text-2xl font-extrabold leading-tight text-white sm:text-3xl">
              {product.name}
            </h1>

            <p className="text-sm leading-relaxed text-slate-300">
              {product.description}
            </p>
          </div>

          {/* Price Block */}
          <div className="flex flex-wrap items-baseline gap-3 rounded-xl border border-[#222834] bg-[#13171F] p-4">
            <span className="tabular-nums font-display text-3xl font-extrabold text-white">
              {formatInr(finalPrice)}
            </span>
            {finalMrp > finalPrice && (
              <span className="tabular-nums text-base text-slate-500 line-through">
                {formatInr(finalMrp)}
              </span>
            )}
            <span className="ml-auto rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-400">
              In Stock • 24H Dispatch
            </span>
          </div>

          {/* Variant Pills */}
          {product.variants.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-bold tracking-wider text-slate-400 uppercase">
                Select {activeVariant?.group || "Option"}:{" "}
                <span className="text-white">{activeVariant?.label}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((variant) => {
                  const selected = variant.id === activeVariant?.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => setSelectedVariantId(variant.id)}
                      className={`min-h-[44px] rounded-lg border px-3.5 text-xs font-bold transition ${
                        selected
                          ? "border-[#EF4444] bg-[#EF4444]/20 text-white"
                          : "border-[#222834] bg-[#13171F] text-slate-300 hover:border-slate-500"
                      }`}
                    >
                      {variant.label}
                      {variant.priceDeltaInr
                        ? ` (${variant.priceDeltaInr > 0 ? "+" : ""}${formatInr(
                            variant.priceDeltaInr
                          )})`
                        : ""}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Desktop Action Buttons */}
          <div className="hidden gap-3 md:flex">
            <button
              type="button"
              onClick={() => addToCart(product, activeVariant?.label, finalPrice)}
              className="flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-lg border border-[#222834] bg-[#13171F] px-5 text-sm font-bold text-white transition hover:border-[#EF4444]"
            >
              <ShoppingBag className="h-4 w-4 text-[#EF4444]" />
              <span>Add to Bag</span>
            </button>

            <button
              type="button"
              onClick={handleBuyNow}
              className="flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#EF4444] px-5 text-sm font-bold text-white transition hover:bg-red-600"
            >
              <span>Buy Now (COD / UPI)</span>
            </button>

            <a
              href={waInquiryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[50px] items-center justify-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-4 text-sm font-bold text-emerald-400 transition hover:bg-emerald-500/25"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Ask on WhatsApp</span>
            </a>
          </div>

          {/* 6-Digit Pincode Delivery ETA Checker */}
          <div className="rounded-xl border border-[#222834] bg-[#13171F] p-4">
            <p className="mb-2 flex items-center gap-2 text-xs font-bold text-white">
              <MapPin className="h-4 w-4 text-[#F59E0B]" />
              Check Delivery ETA &amp; Cash on Delivery
            </p>
            <form onSubmit={handlePincodeSubmit} className="flex gap-2">
              <input
                type="text"
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
                placeholder="Enter 6-digit PIN (e.g. 400053)"
                className="min-h-[44px] flex-1 rounded-lg border border-[#222834] bg-[#090B0E] px-3 text-base text-white placeholder:text-slate-500 focus:border-[#EF4444] focus:outline-none"
              />
              <button
                type="submit"
                disabled={pincode.length !== 6}
                className="min-h-[44px] rounded-lg bg-[#EF4444] px-4 text-xs font-bold text-white disabled:opacity-40"
              >
                Check
              </button>
            </form>

            {pincodeResult && (
              <div className="mt-2.5 flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-xs text-emerald-300">
                <Truck className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-bold">
                    PIN {checkedPincode} • {pincodeResult.zone}
                  </p>
                  <p className="text-emerald-200/90">{pincodeResult.etaText}</p>
                </div>
              </div>
            )}
          </div>

          {/* Mandatory Continuous Unboxing Video Callout */}
          <div className="rounded-xl border border-[#F59E0B]/50 bg-[#F59E0B]/10 p-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#F59E0B]/20 text-[#F59E0B]">
                <Video className="h-5 w-5" />
              </div>
              <div className="space-y-1 text-xs">
                <p className="flex items-center gap-1.5 font-display text-sm font-extrabold text-[#F59E0B]">
                  <ShieldAlert className="h-4 w-4" />
                  Mandatory Continuous Unboxing Video Policy
                </p>
                <p className="leading-relaxed text-slate-200">
                  To protect against courier transit damage or missing items, please record a{" "}
                  <strong>360° continuous, uncut unboxing video</strong> starting from the sealed shipping label until inspection is complete. Claims must be raised on WhatsApp within 48 hours of delivery.
                </p>
              </div>
            </div>
          </div>

          {/* Technical Specs */}
          <div className="rounded-xl border border-[#222834] bg-[#13171F] p-4">
            <p className="mb-2 flex items-center gap-2 font-display text-sm font-bold text-white">
              <PackageCheck className="h-4 w-4 text-[#EF4444]" />
              Specifications
            </p>
            <dl className="divide-y divide-[#222834] text-xs">
              {product.specs.map((spec) => (
                <div
                  key={spec.label}
                  className="flex justify-between gap-4 py-2"
                >
                  <dt className="text-slate-400">{spec.label}</dt>
                  <dd className="text-right font-semibold text-white">
                    {spec.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>

      {/* Sticky Mobile Bottom Action Bar */}
      <div className="fixed right-0 bottom-[calc(55px+env(safe-area-inset-bottom))] left-0 z-30 border-t border-[#222834] bg-[#090B0E]/95 px-3 py-2 backdrop-blur-md md:hidden">
        <div className="flex items-center gap-2">
          <a
            href={waInquiryUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[46px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-emerald-500/50 bg-emerald-500/15 px-3 text-xs font-bold text-emerald-400"
          >
            <MessageCircle className="h-4 w-4 shrink-0" />
            <span>Ask on WhatsApp</span>
          </a>

          <button
            type="button"
            onClick={handleBuyNow}
            className="flex min-h-[46px] flex-[1.2] items-center justify-center gap-1.5 rounded-lg bg-[#EF4444] px-3 text-xs font-bold text-white shadow-lg"
          >
            <span>Buy Now (COD / UPI)</span>
          </button>
        </div>
      </div>
    </div>
  );
}
