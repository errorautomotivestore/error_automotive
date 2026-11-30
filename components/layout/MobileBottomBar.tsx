"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Grid2x2, Home, MessageCircle, ShoppingBag } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { buildWhatsAppUrl, storeConfig } from "@/lib/store-config";

export function MobileBottomBar() {
  const pathname = usePathname();
  const { totalItems, setIsCartOpen, setIsFilterOpen } = useStore();

  const whatsappHref = buildWhatsAppUrl(
    `Hi ${storeConfig.brandName}, I want to know more about your performance and styling accessories.`
  );

  return (
    <nav
      aria-label="Mobile Navigation"
      className="fixed right-0 bottom-0 left-0 z-40 border-t border-[#222834] bg-[#090B0E]/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <div className="grid grid-cols-4">
        <Link
          href="/"
          className={`flex min-h-[54px] flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-semibold ${
            pathname === "/" ? "text-[#EF4444]" : "text-slate-400"
          }`}
        >
          <Home className="h-5 w-5" />
          <span>Home</span>
        </Link>

        <button
          type="button"
          onClick={() => setIsFilterOpen(true)}
          className={`flex min-h-[54px] flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-semibold ${
            pathname.startsWith("/products") || pathname.startsWith("/category")
              ? "text-[#F59E0B]"
              : "text-slate-400 active:text-white"
          }`}
        >
          <Grid2x2 className="h-5 w-5" />
          <span>Categories</span>
        </button>

        <button
          type="button"
          onClick={() => setIsCartOpen(true)}
          className="flex min-h-[54px] flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-semibold text-slate-300 active:text-white"
        >
          <div className="relative">
            <ShoppingBag className="h-5 w-5" />
            <span className="tabular-nums absolute -top-1.5 -right-2.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#EF4444] px-1 text-[10px] font-bold text-white">
              {totalItems}
            </span>
          </div>
          <span>Cart</span>
        </button>

        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-[54px] flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-semibold text-emerald-400"
        >
          <MessageCircle className="h-5 w-5" />
          <span>WhatsApp</span>
        </a>
      </div>
    </nav>
  );
}
