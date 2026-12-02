"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { CatalogBrowser } from "@/components/store/CatalogBrowser";

function ProductsContent() {
  const searchParams = useSearchParams();
  const categoryParam = searchParams.get("category") || "all";
  const { categories } = useStore();
  const activeCat = categories.find((c) => c.slug === categoryParam);

  return (
    <div className="mx-auto max-w-7xl space-y-3 px-3 pt-3 pb-12 sm:space-y-5 sm:px-6 sm:pt-5">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-zinc-500">
        <Link href="/" className="hover:text-[#18181B]">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link href="/products" className="hover:text-[#18181B]">
          Products
        </Link>
        {activeCat && (
          <>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-semibold text-[#18181B]">{activeCat.name}</span>
          </>
        )}
      </nav>

      <CatalogBrowser
        initialCategorySlug={categoryParam}
        showCategoryStrip
        syncUrl
      />
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-zinc-500">
          Loading catalog...
        </div>
      }
    >
      <ProductsContent />
    </Suspense>
  );
}
