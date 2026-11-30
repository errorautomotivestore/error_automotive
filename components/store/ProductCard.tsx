"use client";

import React from "react";
import Link from "next/link";
import { useStore } from "@/components/providers/StoreProvider";
import { formatInr } from "@/lib/store-config";
import { Product } from "@/lib/types";

interface ProductCardProps {
  product: Product;
  compact?: boolean;
}

export function ProductCard({ product, compact = false }: ProductCardProps) {
  const { addToCart } = useStore();

  const discountPct = Math.max(
    0,
    Math.round(((product.mrpInr - product.salePriceInr) / product.mrpInr) * 100)
  );

  return (
    <article className="group flex flex-col">
      {/* Borderless Studio Image */}
      <Link
        href={`/products/${product.slug}`}
        className="relative block aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#0E1116]"
      >
        <img
          src={product.images[0] || "/logo.png"}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
        />

        {discountPct > 0 && (
          <span className="tabular-nums absolute top-2 left-2 rounded-md bg-[#EF4444] px-2 py-0.5 text-[10px] font-bold tracking-wide text-white">
            -{discountPct}%
          </span>
        )}
      </Link>

      {/* Borderless Details */}
      <div className="flex flex-1 flex-col pt-2.5">
        <Link
          href={`/products?category=${product.categorySlug}`}
          className="truncate text-[11px] font-medium text-slate-400 hover:text-[#F59E0B]"
        >
          {product.category}
        </Link>

        <Link
          href={`/products/${product.slug}`}
          className="mt-0.5 line-clamp-2 min-h-[2.35rem] font-display text-xs font-semibold leading-snug text-white transition group-hover:text-[#EF4444] sm:text-sm"
        >
          {product.name}
        </Link>

        <div className="mt-1.5 flex items-baseline gap-2">
          <span className="tabular-nums text-sm font-bold text-white sm:text-base">
            {formatInr(product.salePriceInr)}
          </span>
          {product.mrpInr > product.salePriceInr && (
            <span className="tabular-nums text-xs text-slate-500 line-through">
              {formatInr(product.mrpInr)}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => addToCart(product, product.variants[0]?.label)}
          className="mt-auto pt-2.5"
        >
          <span className="flex min-h-[42px] w-full items-center justify-center rounded-md border border-white/10 bg-transparent px-3 text-xs font-medium text-slate-100 transition hover:border-[#EF4444]/50 hover:bg-[#EF4444]/15 hover:text-[#EF4444] active:scale-[0.99]">
            {compact ? "Quick Add" : "Add to Bag"}
          </span>
        </button>
      </div>
    </article>
  );
}
