import React from "react";
import Link from "next/link";
import { Instagram, Mail, MessageCircle, ShieldCheck } from "lucide-react";
import { buildWhatsAppUrl, storeConfig } from "@/lib/store-config";

export function Footer() {
  const waHref = buildWhatsAppUrl(
    `Hi ${storeConfig.brandName}, I have a question about a car accessory.`
  );

  return (
    <footer className="mt-14 border-t border-[#2A3039] bg-[#1C2127] px-4 pt-10 pb-24 text-zinc-300 sm:px-6 md:pb-10">
      <div className="mx-auto grid max-w-7xl gap-8 md:grid-cols-3">
        <div>
          <div className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt={storeConfig.brandName}
              className="h-12 w-12 object-contain"
            />
            <div className="leading-none">
              <span className="block font-display text-base font-extrabold tracking-wider text-white">
                ERROR
              </span>
              <span className="block text-[10px] font-bold tracking-[0.22em] text-[#EF4444] uppercase">
                AUTOMOTIVE
              </span>
            </div>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-zinc-400">
            {storeConfig.tagline}. Aftermarket body kits, lighting, performance intakes, exhausts &amp; street mods.
          </p>
          <p className="mt-2 text-xs font-semibold text-[#F59E0B]">
            Coupon: {storeConfig.defaultCoupon} (10% OFF Storewide)
          </p>
        </div>

        <div className="space-y-2 text-xs text-zinc-400">
          <p className="font-display text-sm font-bold text-white">Quick Links</p>
          <div className="flex flex-col gap-2">
            <Link href="/" className="hover:text-white">
              Storefront Catalog
            </Link>
            <Link href="/checkout" className="hover:text-white">
              Cart &amp; Checkout (COD / UPI)
            </Link>
            <Link href="/admin" className="inline-flex items-center gap-1.5 hover:text-white">
              <ShieldCheck className="h-3.5 w-3.5 text-[#EF4444]" /> Admin Dashboard
            </Link>
          </div>
        </div>

        <div className="space-y-2.5 text-xs text-zinc-400">
          <p className="font-display text-sm font-bold text-white">Support &amp; Garage Desk</p>
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 text-emerald-400 hover:underline"
          >
            <MessageCircle className="h-4 w-4" /> WhatsApp ({storeConfig.phoneDisplay})
          </a>
          <a
            href={`mailto:${storeConfig.supportEmail}`}
            className="flex items-center gap-2 hover:text-white"
          >
            <Mail className="h-4 w-4 text-zinc-400" /> {storeConfig.supportEmail}
          </a>
          <a
            href={storeConfig.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 text-zinc-300 hover:text-white hover:underline"
          >
            <Instagram className="h-4 w-4 text-[#EF4444]" /> {storeConfig.instagramHandle}
          </a>
        </div>
      </div>

      <div className="mx-auto mt-8 flex max-w-7xl flex-col items-center justify-between gap-2 border-t border-[#2A3039] pt-5 text-[11px] text-zinc-500 sm:flex-row">
        <p>© {new Date().getFullYear()} {storeConfig.brandName}. All rights reserved.</p>
        <p>Mandatory Continuous Unboxing Video Required for Transit Claims.</p>
      </div>
    </footer>
  );
}
