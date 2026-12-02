"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Tag,
  Trash2,
  Truck,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { ResponsiveSheet } from "@/components/ui/ResponsiveSheet";
import {
  formatCouponBenefit,
  formatInr,
  storeConfig,
} from "@/lib/store-config";

export function CartSheet() {
  const {
    cart,
    coupons,
    isCartOpen,
    setIsCartOpen,
    updateCartQty,
    removeFromCart,
    subtotalInr,
    discountInr,
    shippingInr,
    totalInr,
    totalItems,
    freeShippingRemaining,
    appliedCoupon,
    appliedCouponObj,
    isEligibleFirstOrder,
    applyCoupon,
    removeCoupon,
    getAvailableStockForProduct,
    getInCartQtyForProduct,
  } = useStore();

  const hasStockConflict = useMemo(
    () =>
      cart.some(
        (item) =>
          getInCartQtyForProduct(item.productId) >
          getAvailableStockForProduct(item.productId)
      ),
    [cart, getAvailableStockForProduct, getInCartQtyForProduct]
  );

  const [couponInput, setCouponInput] = useState("");
  const [couponMsg, setCouponMsg] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const visibleCoupons = useMemo(
    () =>
      coupons.filter(
        (c) => c.active && (!c.firstOrderOnly || isEligibleFirstOrder)
      ),
    [coupons, isEligibleFirstOrder]
  );

  const featuredOffer = visibleCoupons[0] || coupons.find((c) => c.active);

  const handleApplyCode = (raw: string) => {
    const res = applyCoupon(raw);
    setCouponMsg({ ok: res.ok, text: res.message });
    if (res.ok) setCouponInput("");
  };

  const progressPct = Math.min(
    100,
    Math.round(
      ((subtotalInr - discountInr) / storeConfig.freeShippingThresholdInr) * 100
    )
  );

  return (
    <ResponsiveSheet
      open={isCartOpen}
      onClose={() => setIsCartOpen(false)}
      title={`Your Bag (${totalItems})`}
      subtitle="Prepaid via WhatsApp UPI • 24H Dispatch After Payment"
      desktopMode="drawer"
      footer={
        cart.length > 0 ? (
          <div className="space-y-3">
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-zinc-600">
                <span>Subtotal</span>
                <span className="tabular-nums font-medium text-[#18181B]">{formatInr(subtotalInr)}</span>
              </div>
              {discountInr > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Coupon ({appliedCoupon})</span>
                  <span className="tabular-nums font-semibold">-{formatInr(discountInr)}</span>
                </div>
              )}
              <div className="flex justify-between text-zinc-600">
                <span>Pan-India Shipping</span>
                <span className="tabular-nums font-medium text-[#18181B]">
                  {shippingInr === 0 ? "FREE" : formatInr(shippingInr)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#E4E4E7] pt-2 text-sm font-bold text-[#18181B]">
                <span>Total Payable</span>
                <span className="tabular-nums text-base text-[#0F294A]">
                  {formatInr(totalInr)}
                </span>
              </div>
            </div>

            {hasStockConflict ? (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-center text-xs font-bold text-red-700">
                Please lower quantities or remove out-of-stock items above to continue.
              </div>
            ) : (
              <Link
                href="/checkout"
                onClick={() => setIsCartOpen(false)}
                className="flex min-h-[46px] w-full items-center justify-center rounded bg-[#0F294A] px-4 text-xs font-bold tracking-wide text-white transition hover:bg-[#091B33]"
              >
                Proceed to Checkout (WhatsApp UPI)
              </Link>
            )}
          </div>
        ) : undefined
      }
    >
      {/* Free Shipping Bar */}
      <div className="mb-4 rounded border border-[#E4E4E7] bg-[#F4F4F2] p-3">
        <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold">
          <Truck className="h-4 w-4 text-[#0F294A]" />
          {freeShippingRemaining === 0 && cart.length > 0 ? (
            <span className="text-emerald-700">
              Unlocked FREE Pan-India Express Shipping!
            </span>
          ) : (
            <span className="text-[#18181B]">
              Add{" "}
              <strong className="tabular-nums text-[#0F294A]">
                {formatInr(freeShippingRemaining)}
              </strong>{" "}
              more for FREE Express Shipping
            </span>
          )}
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-300">
          <div
            className="h-full rounded-full bg-[#0F294A] transition-all"
            style={{ width: `${cart.length === 0 ? 0 : progressPct}%` }}
          />
        </div>
      </div>

      {cart.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-md border border-[#E4E4E7] bg-[#F4F4F2] text-zinc-500">
            <ShoppingBag className="h-7 w-7" />
          </div>
          <p className="font-display text-base font-bold text-[#18181B]">
            Your Bag is Empty
          </p>
          <p className="mt-1 max-w-xs text-xs text-zinc-500">
            {featuredOffer ? (
              <>
                Add performance mods, LEDs, or body kits and apply{" "}
                <span className="font-bold text-[#0F294A]">
                  {featuredOffer.code}
                </span>{" "}
                for {formatCouponBenefit(featuredOffer)}.
              </>
            ) : (
              "Add performance mods, LEDs, or body kits to build your setup."
            )}
          </p>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            className="mt-5 min-h-[44px] rounded bg-[#18181B] px-5 text-xs font-bold text-white"
          >
            Browse Accessories
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Coupons Box + Quick-Apply Promo Chips */}
          <div className="space-y-2 rounded-xl border border-dashed border-[#0F294A]/35 bg-[#F4F7FC] p-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="flex min-w-0 items-center gap-1.5 font-bold text-[#0F294A]">
                <Tag className="h-3.5 w-3.5 shrink-0" />
                {appliedCouponObj ? (
                  <span className="truncate">
                    {appliedCouponObj.code} Applied •{" "}
                    {formatCouponBenefit(appliedCouponObj)}
                  </span>
                ) : (
                  <span>Offers &amp; Coupons</span>
                )}
              </span>
              {appliedCoupon && (
                <button
                  type="button"
                  onClick={() => {
                    removeCoupon();
                    setCouponMsg(null);
                  }}
                  className="shrink-0 font-bold text-zinc-700 underline"
                >
                  Remove
                </button>
              )}
            </div>

            {appliedCouponObj &&
              appliedCouponObj.minOrderInr > 0 &&
              subtotalInr < appliedCouponObj.minOrderInr && (
                <p className="text-[11px] font-semibold text-amber-700">
                  Add {formatInr(appliedCouponObj.minOrderInr - subtotalInr)}{" "}
                  more to activate {appliedCouponObj.code} discount.
                </p>
              )}

            {!appliedCoupon && (
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder={featuredOffer?.code || storeConfig.defaultCoupon}
                  className="min-h-[38px] min-w-0 flex-1 rounded-lg border border-zinc-300 bg-white px-2.5 text-base font-bold uppercase text-[#111318] placeholder:text-zinc-400 focus:border-[#0F294A] focus:outline-none sm:text-xs"
                />
                <button
                  type="button"
                  onClick={() => handleApplyCode(couponInput)}
                  className="min-h-[38px] shrink-0 rounded-lg bg-[#0F294A] px-3 text-xs font-bold text-white"
                >
                  Apply
                </button>
              </div>
            )}

            {couponMsg && (
              <p
                className={`text-[11px] font-semibold ${
                  couponMsg.ok ? "text-emerald-700" : "text-red-600"
                }`}
              >
                {couponMsg.text}
              </p>
            )}

            {visibleCoupons.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {visibleCoupons.map((c) => {
                  const isApplied = appliedCouponObj?.id === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => handleApplyCode(c.code)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                        isApplied
                          ? "border-emerald-600 bg-emerald-600 text-white"
                          : "border-[#0F294A]/20 bg-white text-[#0F294A] hover:border-[#0F294A]"
                      }`}
                    >
                      {c.firstOrderOnly && (
                        <Sparkles className="h-3 w-3 shrink-0" />
                      )}
                      <span>{c.code}</span>
                      <span className="opacity-80">
                        •{" "}
                        {c.discountType === "flat"
                          ? `${formatInr(c.discountValue)} OFF`
                          : `${c.discountValue}% OFF`}
                      </span>
                      {c.firstOrderOnly && (
                        <span
                          className={`rounded px-1 py-0.5 text-[9px] font-extrabold uppercase ${
                            isApplied
                              ? "bg-white/20 text-white"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          1st Order
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {cart.map((item) => {
            const availStock = getAvailableStockForProduct(item.productId);
            const totalForProduct = getInCartQtyForProduct(item.productId);
            const isOutOfStock = availStock <= 0;
            const exceedsStock = totalForProduct > availStock;
            const atLimit = isOutOfStock || totalForProduct >= availStock;

            return (
              <div
                key={item.key}
                className="flex gap-3 rounded border border-[#E4E4E7] bg-white p-2.5"
              >
                <Link
                  href={`/products/${item.slug}`}
                  onClick={() => setIsCartOpen(false)}
                  className="h-20 w-20 shrink-0 overflow-hidden rounded border border-[#E4E4E7] bg-[#111419]"
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    className="h-full w-full object-cover"
                  />
                </Link>

                <div className="flex min-w-0 flex-1 flex-col justify-between">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`/products/${item.slug}`}
                        onClick={() => setIsCartOpen(false)}
                        className="line-clamp-1 text-xs font-bold text-[#18181B] hover:text-[#0F294A]"
                      >
                        {item.name}
                      </Link>
                      <p className="mt-0.5 text-[11px] text-zinc-500">
                        {item.variantLabel} • {item.category}
                      </p>
                      {isOutOfStock ? (
                        <p className="mt-0.5 text-[11px] font-bold text-red-600">
                          Out of stock — remove item
                        </p>
                      ) : exceedsStock ? (
                        <p className="mt-0.5 text-[11px] font-bold text-red-600">
                          Only {availStock} available in stock
                        </p>
                      ) : availStock <= 5 ? (
                        <p className="mt-0.5 text-[11px] font-semibold text-amber-700">
                          Only {availStock} left in stock
                        </p>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.key)}
                      aria-label={`Remove ${item.name}`}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded text-zinc-400 hover:bg-zinc-100 hover:text-[#0F294A]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-2 flex items-center justify-between">
                    <span className="tabular-nums text-sm font-extrabold text-[#18181B]">
                      {formatInr(item.priceInr * item.qty)}
                    </span>

                    <div className="flex items-center gap-1 rounded border border-[#E4E4E7] bg-[#F4F4F2] p-0.5">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.key, item.qty - 1)}
                        aria-label="Decrease quantity"
                        className="flex h-9 w-9 items-center justify-center rounded text-[#18181B] hover:bg-white"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="tabular-nums w-6 text-center text-xs font-bold text-[#18181B]">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        disabled={atLimit}
                        onClick={() => updateCartQty(item.key, item.qty + 1)}
                        aria-label="Increase quantity"
                        className="flex h-9 w-9 items-center justify-center rounded text-[#18181B] hover:bg-white disabled:cursor-not-allowed disabled:opacity-35"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </ResponsiveSheet>
  );
}
