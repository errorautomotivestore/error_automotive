"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check, Plus } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { formatInr, getProductAvailableStock } from "@/lib/store-config";
import { Product } from "@/lib/types";

interface ProductCardProps {
  product: Product;
  compact?: boolean;
  priority?: boolean;
}

export function ProductCard({ product, priority = false }: ProductCardProps) {
  const { addToCart, getInCartQtyForProduct } = useStore();
  const [justAdded, setJustAdded] = useState(false);

  const availableStock = getProductAvailableStock(product);
  const isOutOfStock = availableStock <= 0;
  const inCartQty = getInCartQtyForProduct(product.id);
  const atMaxStock = !isOutOfStock && inCartQty >= availableStock;

  const discountPct = Math.max(
    0,
    Math.round(((product.mrpInr - product.salePriceInr) / product.mrpInr) * 100)
  );

  const handleQuickAdd = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) return;
    addToCart(product, product.variants[0]?.label);
    if (!atMaxStock) {
      setJustAdded(true);
      setTimeout(() => setJustAdded(false), 900);
    }
  };

  return (
    <article className="group flex flex-col">
      {/* Clean Soft Image Well + Corner Quick Add */}
      <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-[#F4F5F7]">
        <Link
          href={`/products/${product.slug}`}
          className="block h-full w-full"
        >
          <img
            src={product.images[0] || "/logo.png"}
            alt={product.name}
            loading={priority ? "eager" : "lazy"}
            decoding="async"
            fetchPriority={priority ? "high" : "auto"}
            className={`h-full w-full object-cover transition duration-500 ${
              isOutOfStock
                ? "opacity-55 grayscale"
                : "group-hover:scale-105"
            }`}
          />
        </Link>

        {isOutOfStock ? (
          <span className="pointer-events-none absolute top-2.5 left-2.5 rounded-full bg-red-600 px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow-xs">
            OUT OF STOCK
          </span>
        ) : (
          <>
            {discountPct > 0 && (
              <span className="tabular-nums pointer-events-none absolute top-2.5 left-2.5 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-extrabold text-[#111318] shadow-xs">
                -{discountPct}%
              </span>
            )}
            {availableStock <= 5 && (
              <span className="tabular-nums pointer-events-none absolute bottom-2.5 left-2.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-900 shadow-xs">
                Only {availableStock} left
              </span>
            )}
          </>
        )}

        <button
          type="button"
          disabled={isOutOfStock}
          onClick={handleQuickAdd}
          aria-label={
            isOutOfStock
              ? `${product.name} out of stock`
              : `Quick add ${product.name} to bag`
          }
          className={`absolute right-2.5 bottom-2.5 flex h-10 w-10 items-center justify-center rounded-full shadow-md transition active:scale-95 ${
            isOutOfStock
              ? "cursor-not-allowed bg-zinc-300 text-zinc-500 shadow-none"
              : justAdded
              ? "bg-emerald-600 text-white"
              : atMaxStock
              ? "bg-zinc-700 text-white"
              : "bg-[#0F294A] text-white hover:bg-[#091B33]"
          }`}
        >
          {justAdded ? (
            <Check className="h-4 w-4 stroke-[2.5]" />
          ) : (
            <Plus className="h-4 w-4 stroke-[2.5]" />
          )}
        </button>
      </div>

      {/* Minimal D2C Typography */}
      <div className="mt-2 flex flex-1 flex-col px-0.5">
        <Link
          href={`/products?category=${product.categorySlug}`}
          className="truncate text-[11px] font-medium text-zinc-500 hover:text-[#0F294A]"
        >
          {product.category}
        </Link>

        <Link
          href={`/products/${product.slug}`}
          className="mt-0.5 line-clamp-2 font-display text-xs leading-snug font-semibold text-[#111318] transition group-hover:text-[#0F294A] sm:text-sm"
        >
          {product.name}
        </Link>

        <div className="mt-1 flex items-baseline gap-1.5">
          <span className="tabular-nums text-sm font-extrabold text-[#111318] sm:text-base">
            {formatInr(product.salePriceInr)}
          </span>
          {product.mrpInr > product.salePriceInr && (
            <span className="tabular-nums text-xs text-zinc-400 line-through">
              {formatInr(product.mrpInr)}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
