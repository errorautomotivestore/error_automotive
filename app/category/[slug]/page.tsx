"use client";

import React, { use } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { CatalogBrowser } from "@/components/store/CatalogBrowser";

export default function CategoryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const { categories } = useStore();
  const activeCat = categories.find((c) => c.slug === slug);

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-3 pt-4 pb-12 sm:px-6 sm:pt-6">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-400">
        <Link href="/" className="hover:text-white">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link href="/products" className="hover:text-white">
          Categories
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-semibold text-white">
          {activeCat?.name || slug}
        </span>
      </nav>

      <CatalogBrowser
        initialCategorySlug={slug}
        showCategoryStrip
        syncUrl
      />
    </div>
  );
}
