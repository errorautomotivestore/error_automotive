"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  Truck,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { ResponsiveSheet } from "@/components/ui/ResponsiveSheet";
import { formatInr, storeConfig } from "@/lib/store-config";

export function CartSheet() {
  const {
    cart,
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
    applyCoupon,
    removeCoupon,
  } = useStore();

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
      title={`Your Garage Bag (${totalItems})`}
      subtitle="COD & UPI Protected • 24H Dispatch"
      desktopMode="drawer"
      footer={
        cart.length > 0 ? (
          <div className="space-y-3">
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Subtotal</span>
                <span className="tabular-nums text-white">{formatInr(subtotalInr)}</span>
              </div>
              {discountInr > 0 && (
                <div className="flex justify-between text-emerald-400">
                  <span>Coupon ({appliedCoupon})</span>
                  <span className="tabular-nums">-{formatInr(discountInr)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-400">
                <span>Pan-India Shipping</span>
                <span className="tabular-nums text-white">
                  {shippingInr === 0 ? "FREE" : formatInr(shippingInr)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#222834] pt-2 text-sm font-bold text-white">
                <span>Total Payable</span>
                <span className="tabular-nums text-base text-[#F59E0B]">
                  {formatInr(totalInr)}
                </span>
              </div>
            </div>

            <Link
              href="/checkout"
              onClick={() => setIsCartOpen(false)}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#EF4444] px-4 text-sm font-bold text-white transition hover:bg-red-600"
            >
              <span>Proceed to Checkout (COD / UPI)</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : undefined
      }
    >
      {/* Free Shipping Bar */}
      <div className="mb-4 rounded-xl border border-[#222834] bg-[#090B0E] p-3">
        <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold">
          <Truck className="h-4 w-4 text-[#F59E0B]" />
          {freeShippingRemaining === 0 && cart.length > 0 ? (
            <span className="text-emerald-400">
              Unlocked FREE Pan-India Express Shipping!
            </span>
          ) : (
            <span className="text-slate-200">
              Add{" "}
              <strong className="tabular-nums text-[#F59E0B]">
                {formatInr(freeShippingRemaining)}
              </strong>{" "}
              more for FREE Express Shipping
            </span>
          )}
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#222834]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#EF4444] to-[#F59E0B] transition-all"
            style={{ width: `${cart.length === 0 ? 0 : progressPct}%` }}
          />
        </div>
      </div>

      {cart.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#222834] bg-[#090B0E] text-slate-500">
            <ShoppingBag className="h-7 w-7" />
          </div>
          <p className="font-display text-base font-bold text-white">
            Your Garage Bag is Empty
          </p>
          <p className="mt-1 max-w-xs text-xs text-slate-400">
            Add performance mods, LEDs, or body kits and apply{" "}
            <span className="font-bold text-[#F59E0B]">{storeConfig.defaultCoupon}</span> for 10% off.
          </p>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            className="mt-5 min-h-[44px] rounded-xl bg-[#EF4444] px-5 text-xs font-bold text-white"
          >
            Browse Accessories
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Quick coupon pill */}
          <div className="flex items-center justify-between rounded-xl border border-dashed border-[#F59E0B]/50 bg-[#F59E0B]/10 px-3 py-2 text-xs">
            <span className="flex items-center gap-1.5 font-semibold text-[#F59E0B]">
              <Tag className="h-3.5 w-3.5" />
              {appliedCoupon
                ? `${appliedCoupon} Applied (10% Off)`
                : `Use ${storeConfig.defaultCoupon} for 10% Off`}
            </span>
            {appliedCoupon ? (
              <button
                type="button"
                onClick={removeCoupon}
                className="min-h-[36px] px-2 font-bold text-slate-300 underline"
              >
                Remove
              </button>
            ) : (
              <button
                type="button"
                onClick={() => applyCoupon(storeConfig.defaultCoupon)}
                className="min-h-[36px] rounded-lg bg-[#F59E0B] px-3 font-bold text-[#090B0E]"
              >
                Apply
              </button>
            )}
          </div>

          {cart.map((item) => (
            <div
              key={item.key}
              className="flex gap-3 rounded-xl border border-[#222834] bg-[#090B0E] p-2.5"
            >
              <Link
                href={`/products/${item.slug}`}
                onClick={() => setIsCartOpen(false)}
                className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-[#222834] bg-[#13171F]"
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
                      className="line-clamp-1 text-xs font-bold text-white hover:text-[#EF4444]"
                    >
                      {item.name}
                    </Link>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      {item.variantLabel} • {item.category}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.key)}
                    aria-label={`Remove ${item.name}`}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-[#13171F] hover:text-[#EF4444]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-2 flex items-center justify-between">
                  <span className="tabular-nums text-sm font-extrabold text-white">
                    {formatInr(item.priceInr * item.qty)}
                  </span>

                  <div className="flex items-center gap-1 rounded-xl border border-[#222834] bg-[#13171F] p-0.5">
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.key, item.qty - 1)}
                      aria-label="Decrease quantity"
                      className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-200 hover:bg-[#090B0E]"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="tabular-nums w-6 text-center text-xs font-bold text-white">
                      {item.qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.key, item.qty + 1)}
                      aria-label="Increase quantity"
                      className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-200 hover:bg-[#090B0E]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </ResponsiveSheet>
  );
}
