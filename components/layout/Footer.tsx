import React from "react";
import Link from "next/link";
import { Instagram, Mail, MessageCircle, ShieldCheck } from "lucide-react";
import { buildWhatsAppUrl, storeConfig } from "@/lib/store-config";

export function Footer() {
  const waHref = buildWhatsAppUrl(
    `Hi ${storeConfig.brandName}, I have a question about a car accessory.`
  );

  return (
    <footer className="mt-10 border-t border-[#2A3039] bg-[#1C2127] px-4 pt-8 pb-22 text-zinc-300 sm:px-6 md:mt-14 md:pt-10 md:pb-10">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-3 md:gap-8">
        <div className="col-span-2 md:col-span-1">
          <div className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt={storeConfig.brandName}
              className="h-11 w-auto object-contain sm:h-12"
            />
            <div className="leading-none">
              <span className="block font-display text-base font-extrabold tracking-wider text-white">
                ERROR
              </span>
              <span className="block text-[10px] font-bold tracking-[0.22em] text-[#7DD3FC] uppercase">
                AUTOMOTIVE
              </span>
            </div>
          </div>
          <p className="mt-2.5 text-xs leading-relaxed text-zinc-400">
            {storeConfig.tagline}. Aftermarket body kits, lighting, performance intakes, exhausts &amp; street mods.
          </p>
          <p className="mt-2 text-xs font-semibold text-[#F59E0B]">
            Coupon: {storeConfig.defaultCoupon} (10% OFF Storewide)
          </p>
        </div>

        <div className="min-w-0 space-y-2 text-[11px] text-zinc-400 sm:text-xs">
          <p className="font-display text-xs font-bold text-white sm:text-sm">Quick Links</p>
          <div className="flex flex-col gap-2">
            <Link href="/" className="hover:text-white">
              Storefront Catalog
            </Link>
            <Link href="/checkout" className="hover:text-white">
              Checkout (WhatsApp UPI)
            </Link>
            <Link href="/account" className="hover:text-white">
              My Account &amp; Orders
            </Link>
            <Link href="/admin" className="inline-flex items-center gap-1.5 hover:text-white">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#7DD3FC]" />
              <span>Admin Console</span>
            </Link>
          </div>
        </div>

        <div className="min-w-0 space-y-2 text-[11px] text-zinc-400 sm:text-xs">
          <p className="font-display text-xs font-bold text-white sm:text-sm">Support Desk</p>
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-start gap-1.5 text-emerald-400 hover:underline sm:items-center sm:gap-2"
          >
            <MessageCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 sm:mt-0 sm:h-4 sm:w-4" />
            <span className="break-words">{storeConfig.phoneDisplay}</span>
          </a>
          <a
            href={`mailto:${storeConfig.supportEmail}`}
            className="flex items-start gap-1.5 hover:text-white sm:items-center sm:gap-2"
          >
            <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400 sm:mt-0 sm:h-4 sm:w-4" />
            <span className="break-all">{storeConfig.supportEmail}</span>
          </a>
          <a
            href={storeConfig.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-zinc-300 hover:text-white hover:underline sm:gap-2"
          >
            <Instagram className="h-3.5 w-3.5 shrink-0 text-[#7DD3FC] sm:h-4 sm:w-4" />
            <span className="truncate">{storeConfig.instagramHandle}</span>
          </a>
        </div>
      </div>

      <div className="mx-auto mt-6 flex max-w-7xl flex-col items-center justify-between gap-1.5 border-t border-[#2A3039] pt-4 text-center text-[11px] text-zinc-500 sm:mt-8 sm:flex-row sm:pt-5 sm:text-left">
        <p>© {new Date().getFullYear()} {storeConfig.brandName}. All rights reserved.</p>
        <p>Mandatory Continuous Unboxing Video Required for Transit Claims.</p>
      </div>
    </footer>
  );
}
