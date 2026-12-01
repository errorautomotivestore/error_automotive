"use client";

import React from "react";
import Link from "next/link";
import {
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

            <Link
              href="/checkout"
              onClick={() => setIsCartOpen(false)}
              className="flex min-h-[46px] w-full items-center justify-center rounded bg-[#0F294A] px-4 text-xs font-bold tracking-wide text-white transition hover:bg-[#091B33]"
            >
              Proceed to Checkout (WhatsApp UPI)
            </Link>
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
            Add performance mods, LEDs, or body kits and apply{" "}
            <span className="font-bold text-[#0F294A]">{storeConfig.defaultCoupon}</span> for 10% off.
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
          {/* Quick coupon pill */}
          <div className="flex items-center justify-between rounded border border-dashed border-amber-400 bg-amber-50 px-3 py-2 text-xs">
            <span className="flex items-center gap-1.5 font-semibold text-amber-900">
              <Tag className="h-3.5 w-3.5" />
              {appliedCoupon
                ? `${appliedCoupon} Applied (10% Off)`
                : `Use ${storeConfig.defaultCoupon} for 10% Off`}
            </span>
            {appliedCoupon ? (
              <button
                type="button"
                onClick={removeCoupon}
                className="min-h-[36px] px-2 font-bold text-zinc-700 underline"
              >
                Remove
              </button>
            ) : (
              <button
                type="button"
                onClick={() => applyCoupon(storeConfig.defaultCoupon)}
                className="min-h-[36px] rounded bg-[#18181B] px-3 font-bold text-white"
              >
                Apply
              </button>
            )}
          </div>

          {cart.map((item) => (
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
                      onClick={() => updateCartQty(item.key, item.qty + 1)}
                      aria-label="Increase quantity"
                      className="flex h-9 w-9 items-center justify-center rounded text-[#18181B] hover:bg-white"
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
