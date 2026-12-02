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
    <div className="mx-auto max-w-7xl px-3 pt-4 pb-28 sm:px-6 sm:pt-6 md:pb-12">
      {/* Breadcrumb: Home / [Category] / [Product Name] */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <nav
          aria-label="Breadcrumb"
          className="flex min-w-0 items-center gap-1.5 text-xs text-zinc-500"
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

        <span className="tabular-nums text-xs font-semibold text-zinc-500">
          SKU: {product.sku}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-10">
        {/* Left: Swipeable Multi-Image Gallery */}
        <div className="min-w-0 space-y-3 lg:col-span-6">
          <div className="relative overflow-hidden rounded-2xl bg-[#F4F5F7]">
            <div
              ref={galleryRef}
              onScroll={handleGalleryScroll}
              className="flex snap-x snap-mandatory overflow-x-auto scrollbar-none"
            >
              {product.images.map((img, idx) => (
                <div
                  key={`${img}-${idx}`}
                  className="aspect-[4/3] w-full shrink-0 snap-center bg-[#111419]"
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
              <span className="tabular-nums absolute top-3 left-3 rounded-sm bg-[#0F294A] px-2.5 py-1 text-xs font-bold text-white">
                -{discountPct}%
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
                        ? "w-6 bg-[#0F294A]"
                        : "w-2 bg-white/50"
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
                  className={`h-16 w-20 shrink-0 overflow-hidden rounded border bg-[#111419] transition ${
                    activeSlide === idx
                      ? "border-[#0F294A] ring-1 ring-[#0F294A]"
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
          )}
        </div>

        {/* Right: Product Info, Variants, Pincode Checker, Unboxing Callout */}
        <div className="min-w-0 space-y-5 lg:col-span-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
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

            <h1 className="font-display text-2xl font-extrabold leading-tight text-[#18181B] sm:text-3xl">
              {product.name}
            </h1>

            <p className="text-sm leading-relaxed text-zinc-600">
              {product.description}
            </p>
          </div>

          {/* Price Block */}
          <div className="flex flex-wrap items-baseline gap-3 rounded-md border border-[#E4E4E7] bg-white p-4">
            <span className="tabular-nums font-display text-3xl font-extrabold text-[#18181B]">
              {formatInr(finalPrice)}
            </span>
            {finalMrp > finalPrice && (
              <span className="tabular-nums text-base text-zinc-400 line-through">
                {formatInr(finalMrp)}
              </span>
            )}
            {isOutOfStock ? (
              <span className="ml-auto rounded border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-bold text-red-700">
                Out of Stock
              </span>
            ) : availableStock <= 5 ? (
              <span className="tabular-nums ml-auto rounded border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-900">
                Only {availableStock} Left • 24H Dispatch
              </span>
            ) : (
              <span className="tabular-nums ml-auto rounded border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                In Stock ({availableStock}) • 24H Dispatch
              </span>
            )}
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

      {/* Sticky Mobile Bottom Action Bar */}
      <div className="fixed right-0 bottom-[calc(55px+env(safe-area-inset-bottom))] left-0 z-30 border-t border-[#ECEDEF] bg-white/95 px-3 py-2 backdrop-blur-md md:hidden">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isOutOfStock || atMaxStock}
            onClick={() => addToCart(product, activeVariant?.label, finalPrice)}
            className="flex min-h-[44px] shrink-0 items-center justify-center rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3.5 text-xs font-bold text-[#111318] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isOutOfStock ? "Sold Out" : atMaxStock ? "Max Added" : "+ Bag"}
          </button>

          <a
            href={waInquiryUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 text-xs font-bold text-emerald-800"
          >
            <MessageCircle className="h-4 w-4 shrink-0" />
            <span>Chat</span>
          </a>

          <button
            type="button"
            disabled={isOutOfStock}
            onClick={handleBuyNow}
            className="flex min-h-[44px] flex-[1.4] items-center justify-center rounded-xl bg-[#0F294A] px-3 text-xs font-extrabold text-white hover:bg-[#091B33] disabled:cursor-not-allowed disabled:bg-zinc-300 disabled:text-zinc-500"
          >
            {isOutOfStock ? "Out of Stock" : "Buy (WhatsApp)"}
          </button>
        </div>
      </div>
    </div>
  );
}
