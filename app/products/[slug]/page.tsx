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
  Star,
  Truck,
  Video,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { FlashCountdown } from "@/components/store/FlashCountdown";
import {
  buildWhatsAppUrl,
  formatInr,
  getProductAvailableStock,
} from "@/lib/store-config";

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
    etaText: "Estimated delivery in 3–5 business days (Prepaid via WhatsApp UPI)",
    codAvailable: false,
  };
}

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const router = useRouter();
  const { products, addToCart, getInCartQtyForProduct } = useStore();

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
        <p className="font-display text-2xl font-extrabold text-[#18181B]">
          Product Not Found
        </p>
        <p className="mt-2 text-sm text-zinc-500">
          This item may have sold out or its SKU was updated.
        </p>
        <Link
          href="/products"
          className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded bg-[#0F294A] px-5 text-sm font-bold text-white hover:bg-[#091B33]"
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
    const avail = getProductAvailableStock(product);
    if (avail <= 0) return;
    if (getInCartQtyForProduct(product.id) < avail) {
      addToCart(product, activeVariant?.label, finalPrice, false);
    }
    router.push("/checkout");
  };

  const availableStock = getProductAvailableStock(product);
  const isOutOfStock = availableStock <= 0;
  const inCartQty = getInCartQtyForProduct(product.id);
  const atMaxStock = !isOutOfStock && inCartQty >= availableStock;

  const handlePincodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (/^\d{6}$/.test(pincode)) {
      setCheckedPincode(pincode);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-3 pt-3 pb-24 sm:px-6 sm:pt-6 md:pb-12">
      {/* Compact Back Navigation + SKU */}
      <div className="mb-3 flex items-center justify-between gap-2 sm:mb-4">
        <Link
          href={`/products?category=${product.categorySlug}`}
          className="inline-flex min-h-[34px] items-center gap-1.5 text-xs font-bold text-[#0F294A] hover:underline md:hidden"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to {product.category}</span>
        </Link>

        <nav
          aria-label="Breadcrumb"
          className="hidden min-w-0 items-center gap-1.5 text-xs text-zinc-500 md:flex"
        >
          <Link href="/" className="shrink-0 hover:text-[#18181B]">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" />
          <Link
            href={`/products?category=${product.categorySlug}`}
            className="shrink-0 hover:text-[#18181B]"
          >
            {product.category}
          </Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate font-semibold text-[#18181B]">
            {product.name}
          </span>
        </nav>

        <span className="tabular-nums shrink-0 rounded-md border border-[#ECEDEF] bg-white px-2 py-0.5 text-[11px] font-semibold text-zinc-500">
          SKU: {product.sku}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-10">
        {/* Left: Swipeable Multi-Image Gallery + Mini Thumbs Row */}
        <div className="min-w-0 space-y-2.5 lg:col-span-6">
          <div className="relative overflow-hidden rounded-2xl bg-[#F4F5F7]">
            <div
              ref={galleryRef}
              onScroll={handleGalleryScroll}
              className="flex snap-x snap-mandatory overflow-x-auto scrollbar-none"
            >
              {product.images.map((img, idx) => (
                <div
                  key={`${img}-${idx}`}
                  className="aspect-[16/11] w-full shrink-0 snap-center bg-[#111419] sm:aspect-[4/3]"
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
              <span className="tabular-nums absolute top-3 left-3 rounded-lg bg-[#0F294A] px-2.5 py-1 text-xs font-bold text-white shadow-xs">
                -{discountPct}%
              </span>
            )}

            <span className="tabular-nums absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-extrabold text-[#111318] shadow-xs md:hidden">
              <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
              {product.rating.toFixed(1)}
            </span>

            {product.images.length > 1 && (
              <>
                <div className="absolute right-0 bottom-3 left-0 flex justify-center gap-1.5">
                  {product.images.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      aria-label={`View image ${idx + 1}`}
                      onClick={() => scrollToSlide(idx)}
                      className={`h-2 rounded-full transition-all ${
                        activeSlide === idx
                          ? "w-6 bg-white"
                          : "w-2 bg-white/45"
                      }`}
                    />
                  ))}
                </div>
                <span className="tabular-nums absolute right-3 bottom-2.5 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-bold text-white">
                  {activeSlide + 1} / {product.images.length}
                </span>
              </>
            )}
          </div>

          {/* Option 2: Mini Thumbs Beside Live Stock Pill on Mobile, Full Thumbs on Desktop */}
          <div className="flex items-center justify-between gap-3">
            {product.images.length > 1 ? (
              <div className="flex gap-2 overflow-x-auto pb-0.5 scrollbar-none">
                {product.images.map((img, idx) => (
                  <button
                    key={`${img.slice(0, 24)}-thumb-${idx}`}
                    type="button"
                    onClick={() => scrollToSlide(idx)}
                    className={`h-11 w-11 shrink-0 overflow-hidden rounded-lg border bg-[#111419] transition md:h-16 md:w-20 md:rounded ${
                      activeSlide === idx
                        ? "border-[#0F294A] ring-1.5 ring-[#0F294A]"
                        : "border-[#E4E4E7] opacity-75 hover:opacity-100"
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
            ) : (
              <div />
            )}

            {/* Mobile Stock Status Pill Right Beside Mini Thumbs */}
            <div className="shrink-0 md:hidden">
              {isOutOfStock ? (
                <span className="rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-extrabold text-red-700">
                  Out of Stock
                </span>
              ) : availableStock <= 5 ? (
                <span className="tabular-nums rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-extrabold text-amber-900">
                  Only {availableStock} Left
                </span>
              ) : (
                <span className="tabular-nums rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-extrabold text-emerald-700">
                  In Stock ({availableStock})
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right: Product Info, Price, Variants, WhatsApp Fitment, Pincode Checker */}
        <div className="min-w-0 space-y-4 lg:col-span-6 lg:space-y-5">
          <div className="space-y-1.5 sm:space-y-2">
            <div className="hidden flex-wrap items-center gap-2 md:flex">
              <Link
                href={`/products?category=${product.categorySlug}`}
                className="rounded border border-[#E4E4E7] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#18181B] hover:border-[#0F294A] hover:text-[#0F294A]"
              >
                {product.category}
              </Link>
              <span className="tabular-nums inline-flex items-center gap-1 rounded border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800">
                <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                {product.rating.toFixed(1)} ({product.reviewCount})
              </span>
              {product.isFlashDeal && (
                <FlashCountdown endsAt={product.flashDealEndsAt} />
              )}
            </div>

            {product.isFlashDeal && (
              <div className="md:hidden">
                <FlashCountdown endsAt={product.flashDealEndsAt} />
              </div>
            )}

            <h1 className="font-display text-xl leading-snug font-extrabold text-[#18181B] sm:text-3xl sm:leading-tight">
              {product.name}
            </h1>

            {/* Compact Price Row Immediately Above the Fold */}
            <div className="flex flex-wrap items-baseline gap-2.5 rounded-xl border border-[#E4E4E7] bg-white px-3.5 py-2.5 sm:rounded-md sm:p-4">
              <span className="tabular-nums font-display text-2xl font-extrabold text-[#18181B] sm:text-3xl">
                {formatInr(finalPrice)}
              </span>
              {finalMrp > finalPrice && (
                <span className="tabular-nums text-sm text-zinc-400 line-through sm:text-base">
                  {formatInr(finalMrp)}
                </span>
              )}
              {finalMrp > finalPrice && (
                <span className="tabular-nums text-xs font-extrabold text-emerald-700">
                  Save {formatInr(finalMrp - finalPrice)}
                </span>
              )}
              <div className="ml-auto hidden md:block">
                {isOutOfStock ? (
                  <span className="rounded border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-bold text-red-700">
                    Out of Stock
                  </span>
                ) : availableStock <= 5 ? (
                  <span className="tabular-nums rounded border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-900">
                    Only {availableStock} Left • 24H Dispatch
                  </span>
                ) : (
                  <span className="tabular-nums rounded border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                    In Stock ({availableStock}) • 24H Dispatch
                  </span>
                )}
              </div>
            </div>

            <p className="text-xs leading-relaxed text-zinc-600 sm:text-sm">
              {product.description}
            </p>
          </div>

          {/* Variant Pills (Option 4 Flat D2C) */}
          {product.variants.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-bold tracking-wider text-zinc-500 uppercase">
                {activeVariant?.group || "Option"}:{" "}
                <span className="text-[#18181B]">{activeVariant?.label}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((variant) => {
                  const selected = variant.id === activeVariant?.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => setSelectedVariantId(variant.id)}
                      className={`min-h-[42px] rounded border px-3.5 text-xs font-semibold transition ${
                        selected
                          ? "border-[#18181B] bg-[#18181B] text-white"
                          : "border-[#D4D4D8] bg-white text-[#18181B] hover:border-[#18181B]"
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

          {/* Desktop Action Buttons (Option 4 Flat Solid D2C) */}
          <div className="hidden gap-2.5 md:flex">
            <button
              type="button"
              disabled={isOutOfStock || atMaxStock}
              onClick={() => addToCart(product, activeVariant?.label, finalPrice)}
              className="flex min-h-[48px] flex-1 items-center justify-center rounded border border-[#18181B] bg-white px-5 text-xs font-bold text-[#18181B] transition hover:bg-[#18181B] hover:text-white disabled:cursor-not-allowed disabled:border-zinc-300 disabled:bg-zinc-100 disabled:text-zinc-400"
            >
              {isOutOfStock
                ? "Out of Stock"
                : atMaxStock
                ? `Max ${availableStock} in Bag`
                : "Add to cart"}
            </button>

            <button
              type="button"
              disabled={isOutOfStock}
              onClick={handleBuyNow}
              className="flex min-h-[48px] flex-1 items-center justify-center rounded bg-[#0F294A] px-5 text-xs font-bold text-white transition hover:bg-[#091B33] disabled:cursor-not-allowed disabled:bg-zinc-300 disabled:text-zinc-500"
            >
              {isOutOfStock ? "Sold Out" : "Buy now (WhatsApp UPI)"}
            </button>

            <a
              href={waInquiryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[48px] items-center justify-center gap-2 rounded border border-emerald-300 bg-emerald-50 px-4 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Ask on WhatsApp</span>
            </a>
          </div>

          {/* Mobile Inline WhatsApp Fitment Inquiry Card (replaces duplicate bottom Chat button) */}
          <a
            href={waInquiryUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-900 md:hidden"
          >
            <span className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4 shrink-0 text-emerald-700" />
              <span>Have a car fitment question?</span>
            </span>
            <span className="shrink-0 underline">Ask on WhatsApp →</span>
          </a>

          {/* 6-Digit Pincode Delivery ETA Checker */}
          <div className="rounded-md border border-[#E4E4E7] bg-white p-4">
            <p className="mb-2 flex items-center gap-2 text-xs font-bold text-[#18181B]">
              <MapPin className="h-4 w-4 text-[#0F294A]" />
              Check Delivery ETA &amp; Dispatch Time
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
                className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3 text-base text-[#111318] placeholder:text-zinc-400 focus:border-[#0F294A] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={pincode.length !== 6}
                className="min-h-[44px] shrink-0 rounded-xl bg-[#0F294A] px-5 text-xs font-bold text-white disabled:opacity-40"
              >
                Check
              </button>
            </form>

            {pincodeResult && (
              <div className="mt-2.5 flex items-start gap-2 rounded border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-900">
                <Truck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                <div>
                  <p className="font-bold">
                    PIN {checkedPincode} • {pincodeResult.zone}
                  </p>
                  <p className="text-emerald-800">{pincodeResult.etaText}</p>
                </div>
              </div>
            )}
          </div>

          {/* Mandatory Continuous Unboxing Video Callout */}
          <div className="rounded-md border border-amber-300 bg-amber-50 p-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-amber-100 text-amber-800">
                <Video className="h-5 w-5" />
              </div>
              <div className="space-y-1 text-xs">
                <p className="flex items-center gap-1.5 font-display text-sm font-extrabold text-amber-950">
                  <ShieldAlert className="h-4 w-4 text-amber-700" />
                  Mandatory Continuous Unboxing Video Policy
                </p>
                <p className="leading-relaxed text-amber-900">
                  To protect against courier transit damage or missing items, please record a{" "}
                  <strong>360° continuous, uncut unboxing video</strong> starting from the sealed shipping label until inspection is complete. Claims must be raised on WhatsApp within 48 hours of delivery.
                </p>
              </div>
            </div>
          </div>

          {/* Technical Specs */}
          <div className="rounded-md border border-[#E4E4E7] bg-white p-4">
            <p className="mb-2 flex items-center gap-2 font-display text-sm font-bold text-[#18181B]">
              <PackageCheck className="h-4 w-4 text-[#0F294A]" />
              Specifications
            </p>
            <dl className="divide-y divide-[#E4E4E7] text-xs">
              {product.specs.map((spec) => (
                <div
                  key={spec.label}
                  className="flex justify-between gap-4 py-2"
                >
                  <dt className="text-zinc-500">{spec.label}</dt>
                  <dd className="text-right font-semibold text-[#18181B]">
                    {spec.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>

      {/* Single Clean Mobile Sticky Dock (Option 2: Live Price Left + Bag & Checkout Right) */}
      <div className="fixed right-0 bottom-0 left-0 z-40 border-t border-[#ECEDEF] bg-white/95 px-3 pt-2.5 pb-[max(0.65rem,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(15,23,42,0.06)] backdrop-blur-md md:hidden">
        <div className="flex items-center justify-between gap-2.5">
          <div className="min-w-0 leading-tight">
            <div className="flex items-baseline gap-1.5">
              <span className="tabular-nums font-display text-lg font-extrabold text-[#111318]">
                {formatInr(finalPrice)}
              </span>
              {finalMrp > finalPrice && (
                <span className="tabular-nums text-[11px] text-zinc-400 line-through">
                  {formatInr(finalMrp)}
                </span>
              )}
            </div>
            <p className="truncate text-[10px] font-semibold text-zinc-500">
              {isOutOfStock
                ? "Currently out of stock"
                : inCartQty > 0
                ? `${inCartQty} in bag • 24H dispatch`
                : "Prepaid UPI • 24H dispatch"}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              disabled={isOutOfStock || atMaxStock}
              onClick={() => addToCart(product, activeVariant?.label, finalPrice)}
              className="flex min-h-[44px] items-center justify-center rounded-xl border border-[#18181B] bg-white px-3.5 text-xs font-extrabold text-[#111318] transition active:scale-95 disabled:cursor-not-allowed disabled:border-zinc-300 disabled:text-zinc-400"
            >
              {isOutOfStock ? "Sold Out" : atMaxStock ? "Max Added" : "+ Bag"}
            </button>

            <button
              type="button"
              disabled={isOutOfStock}
              onClick={handleBuyNow}
              className="flex min-h-[44px] items-center justify-center rounded-xl bg-[#0F294A] px-4 text-xs font-extrabold text-white shadow-xs transition hover:bg-[#091B33] active:scale-95 disabled:cursor-not-allowed disabled:bg-zinc-300 disabled:text-zinc-500"
            >
              {isOutOfStock ? "Unavailable" : "Checkout"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
