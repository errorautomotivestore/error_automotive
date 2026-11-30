import { CategoryItem } from "./types";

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
  supportEmail: "support@errorautomotive.in",
  defaultCoupon: "ERROR10",
  defaultCouponDiscountPercent: 10,
  freeShippingThresholdInr: 1999,
  standardShippingInr: 99,
  codFeeInr: 0,
  adminPin: process.env.NEXT_PUBLIC_ADMIN_PIN || "ERROR2025",
  announcementMessages: [
    "FREE PAN-INDIA SHIPPING ABOVE ₹1,999  •  CASH ON DELIVERY AVAILABLE  •  WHATSAPP ORDER SUPPORT",
    "USE CODE ERROR10 FOR 10% OFF ALL BODY KITS, EXHAUSTS & LIGHTING",
    "24-HOUR DISPATCH ON SMOKE TAIL LAMPS, LOUVERS, INTAKES & WHEEL HARDWARE",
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
