import { CategoryItem, StoryHighlight } from "./types";

export const DEFAULT_STORIES: StoryHighlight[] = [
  {
    id: "story-splitter",
    title: "42% Off Lip",
    badge: "FLASH OFFER",
    offerText:
      "Flat 42% OFF Double-Chin Front Splitter Lip + Free Pan-India Express Shipping.",
    image: "/products/splitter.jpg",
    ctaLabel: "Shop Splitter",
    ctaHref: "/products/double-chin-gloss-front-splitter-lip",
    active: true,
    sortOrder: 1,
  },
  {
    id: "story-leds",
    title: "RGB Glow",
    badge: "NIGHT SPEC",
    offerText:
      "App-Controlled RGB Underglow & Sequential Smoke Taillamps — Extra 10% OFF with code ERROR10.",
    image: "/products/taillight.jpg",
    ctaLabel: "Shop Lighting",
    ctaHref: "/products?category=led-ambient-lighting",
    active: true,
    sortOrder: 2,
  },
  {
    id: "story-intake",
    title: "Intake Drop",
    badge: "PERFORMANCE",
    offerText:
      "High-Flow Cold Air Intake Cones & Carbon Exhaust Tips back in stock for 24H dispatch.",
    image: "/products/intake.jpg",
    ctaLabel: "Shop Intakes",
    ctaHref: "/products?category=performance-air-filters",
    active: true,
    sortOrder: 3,
  },
  {
    id: "story-caliper",
    title: "Caliper Kit",
    badge: "BESTSELLER",
    offerText:
      "CNC Alloy Brake Caliper Covers + Spike Lug Kits — Upgrade all 4 wheels from ₹1,899.",
    image: "/products/caliper.jpg",
    ctaLabel: "Shop Wheels",
    ctaHref: "/products?category=caliper-covers-wheel-caps",
    active: true,
    sortOrder: 4,
  },
  {
    id: "story-cockpit",
    title: "Cockpit Mods",
    badge: "INTERIOR DROP",
    offerText:
      "Crystal Touch Gear Knobs, Forged Carbon Shifters & Alcantara Deep-Dish Steering Wheels.",
    image: "/products/knob.jpg",
    ctaLabel: "Shop Interior",
    ctaHref: "/products?category=gear-knobs-interior",
    active: true,
    sortOrder: 5,
  },
];

export const DEFAULT_CATEGORIES: CategoryItem[] = [
  {
    id: "cat-body-kits",
    slug: "body-kits-exterior",
    name: "Body Kits & Exterior",
    shortName: "Body Kits",
    description: "Front splitters, side louvers & mirror caps",
    image: "/products/splitter.jpg",
    accent: "#EF4444",
  },
  {
    id: "cat-led-lighting",
    slug: "led-ambient-lighting",
    name: "LED & Ambient Lighting",
    shortName: "LED & Lighting",
    description: "Smoke scanning lamps & RGB underglow",
    image: "/products/taillight.jpg",
    accent: "#F59E0B",
  },
  {
    id: "cat-air-filters",
    slug: "performance-air-filters",
    name: "Performance Air Filters",
    shortName: "Air Filters & Exhaust",
    description: "Cold air cones & carbon exhaust tips",
    image: "/products/intake.jpg",
    accent: "#EF4444",
  },
  {
    id: "cat-calipers-caps",
    slug: "caliper-covers-wheel-caps",
    name: "Caliper Covers & Wheel Caps",
    shortName: "Calipers & Caps",
    description: "Alloy caliper covers, spike lugs & caps",
    image: "/products/caliper.jpg",
    accent: "#F59E0B",
  },
  {
    id: "cat-gear-knobs",
    slug: "gear-knobs-interior",
    name: "Gear Knobs & Interior",
    shortName: "Gear Knobs & Cockpit",
    description: "Crystal knobs, carbon shifters & suede wheels",
    image: "/products/knob.jpg",
    accent: "#EF4444",
  },
  {
    id: "cat-car-audio",
    slug: "car-audio-speakers",
    name: "Car Audio & Speakers",
    shortName: "Car Audio",
    description: "Under-seat subwoofers & QLED CarPlay",
    image: "/products/subwoofer.svg",
    accent: "#F59E0B",
  },
  {
    id: "cat-chargers-gadgets",
    slug: "chargers-gadgets",
    name: "Chargers & Gadgets",
    shortName: "Chargers & Gadgets",
    description: "OBD2 boost pods & fast car chargers",
    image: "/products/boostgauge.jpg",
    accent: "#EF4444",
  },
  {
    id: "cat-suspension-utility",
    slug: "suspension-utility",
    name: "Suspension & Utility",
    shortName: "Suspension & Utility",
    description: "Coil spring buffers & strut tower bars",
    image: "/products/coilbuffer.svg",
    accent: "#F59E0B",
  },
];

export const storeConfig = {
  brandName: "Error Automotive",
  shortName: "ERROR AUTO",
  tagline: "Performance & Street Styling Accessories",
  whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "919037014965",
  phoneDisplay: "+91 9037014965",
  instagramHandle: "@error_automotive",
  instagramUrl: "https://www.instagram.com/error_automotive?lqvp=ZG1hdzFraDRhY3Qw",
  supportEmail: "errorautomotive.store@gmail.com",
  adminEmail: "errorautomotive.store@gmail.com",
  defaultCustomerPassword: "WELCOMEERROR",
  defaultCoupon: "ERROR10",
  defaultCouponDiscountPercent: 10,
  freeShippingThresholdInr: 1999,
  standardShippingInr: 99,
  announcementMessages: [
    "PREPAID ORDERS VIA WHATSAPP UPI CHAT  •  DISPATCH WITHIN 24H AFTER PAYMENT CONFIRMATION",
    "USE CODE ERROR10 FOR 10% OFF ALL BODY KITS, EXHAUSTS & LIGHTING",
    "FREE PAN-INDIA SHIPPING ABOVE ₹1,999  •  DIRECT WHATSAPP GARAGE SUPPORT",
  ],
  categories: DEFAULT_CATEGORIES,
} as const;

export function buildWhatsAppUrl(message: string): string {
  const cleanNumber = storeConfig.whatsappNumber.replace(/[^\d]/g, "");
  return `https://wa.me/${cleanNumber}?text=${encodeURIComponent(message)}`;
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function slugifyText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
