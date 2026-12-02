"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Grid2x2, Home, MessageCircle, ShoppingBag } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { buildWhatsAppUrl, storeConfig } from "@/lib/store-config";

export function MobileBottomBar() {
  const pathname = usePathname();
  const { totalItems, setIsCartOpen } = useStore();

  const whatsappHref = buildWhatsAppUrl(
    `Hi ${storeConfig.brandName}, I want to know more about your performance and styling accessories.`
  );

  const isShopActive =
    pathname.startsWith("/products") || pathname.startsWith("/category");
  const isProductDetailPage =
    pathname.startsWith("/products/") && pathname !== "/products";

  if (isProductDetailPage) {
    return null;
  }

  return (
    <nav
      aria-label="Mobile Navigation"
      className="fixed right-0 bottom-0 left-0 z-40 border-t border-[#ECEDEF] bg-white/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <div className="grid grid-cols-4">
        <Link
          href="/"
          className={`flex min-h-[54px] flex-col items-center justify-center gap-0.5 px-1 text-[11px] transition ${
            pathname === "/"
              ? "font-bold text-[#0F294A]"
              : "font-medium text-zinc-500 hover:text-[#111318]"
          }`}
        >
          <Home className="h-5 w-5" />
          <span>Home</span>
        </Link>

        <Link
          href="/products"
          className={`flex min-h-[54px] flex-col items-center justify-center gap-0.5 px-1 text-[11px] transition ${
            isShopActive
              ? "font-bold text-[#0F294A]"
              : "font-medium text-zinc-500 hover:text-[#111318]"
          }`}
        >
          <Grid2x2 className="h-5 w-5" />
          <span>Shop</span>
        </Link>

        <button
          type="button"
          onClick={() => setIsCartOpen(true)}
          className="flex min-h-[54px] flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-medium text-zinc-600 active:text-[#111318]"
        >
          <div className="relative">
            <ShoppingBag className="h-5 w-5" />
            <span className="tabular-nums absolute -top-1.5 -right-2.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#0F294A] px-1 text-[10px] font-bold text-white">
              {totalItems}
            </span>
          </div>
          <span>Bag</span>
        </button>

        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-[54px] flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-semibold text-emerald-700"
        >
          <MessageCircle className="h-5 w-5" />
          <span>Chat</span>
        </a>
      </div>
    </nav>
  );
}
