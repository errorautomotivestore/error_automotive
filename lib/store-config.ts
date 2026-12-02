import { CategoryItem, Coupon, StoryHighlight } from "./types";

export const DEFAULT_COUPONS: Coupon[] = [
  {
    id: "cpn-first15",
    code: "FIRST15",
    description:
      "First-Time User Exclusive — 15% OFF your first order above ₹999 (up to ₹1,500 off)",
    discountType: "percent",
    discountValue: 15,
    minOrderInr: 999,
    maxDiscountInr: 1500,
    firstOrderOnly: true,
    active: true,
  },
  {
    id: "cpn-error10",
    code: "ERROR10",
    description:
      "Storewide 10% OFF on body kits, exhausts, ambient LEDs & cockpit mods",
    discountType: "percent",
    discountValue: 10,
    minOrderInr: 0,
    maxDiscountInr: null,
    firstOrderOnly: false,
    active: true,
  },
];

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

export function calculateCouponDiscount(
  coupon: Coupon | null | undefined,
  subtotalInr: number
): number {
  if (!coupon || !coupon.active || subtotalInr <= 0) return 0;
  if (coupon.minOrderInr > 0 && subtotalInr < coupon.minOrderInr) return 0;

  if (coupon.discountType === "flat") {
    return Math.min(subtotalInr, Math.max(0, Math.round(coupon.discountValue)));
  }

  const rawPercentOff = Math.round((subtotalInr * coupon.discountValue) / 100);
  const cappedOff =
    coupon.maxDiscountInr && coupon.maxDiscountInr > 0
      ? Math.min(rawPercentOff, coupon.maxDiscountInr)
      : rawPercentOff;

  return Math.min(subtotalInr, Math.max(0, cappedOff));
}

export function formatCouponBenefit(coupon: Coupon): string {
  if (coupon.discountType === "flat") {
    return `Flat ${formatInr(coupon.discountValue)} OFF`;
  }
  const capText =
    coupon.maxDiscountInr && coupon.maxDiscountInr > 0
      ? ` (up to ${formatInr(coupon.maxDiscountInr)})`
      : "";
  return `${coupon.discountValue}% OFF${capText}`;
}

export const COURIER_SERVICES = [
  "Delhivery",
  "BlueDart",
  "DTDC",
  "Xpressbees",
  "India Post",
  "Ecom Express",
  "Trackon",
  "Other",
] as const;

export function buildCourierTrackingUrl(
  courierName?: string,
  trackingNumber?: string,
  explicitUrl?: string
): string | undefined {
  const manual = explicitUrl?.trim();
  if (manual) {
    return /^https?:\/\//i.test(manual) ? manual : `https://${manual}`;
  }
  const code = trackingNumber?.trim();
  if (!code) return undefined;

  const partner = (courierName || "").trim().toLowerCase();
  const encoded = encodeURIComponent(code);

  if (partner.includes("delhivery")) {
    return `https://www.delhivery.com/track/package/${encoded}`;
  }
  if (partner.includes("bluedart")) {
    return `https://www.bluedart.com/tracking?trackFor=0&trackNo=${encoded}`;
  }
  if (partner.includes("dtdc")) {
    return `https://www.dtdc.in/tracking/shipment-tracking.asp?strCnno=${encoded}`;
  }
  if (partner.includes("xpressbees")) {
    return `https://www.xpressbees.com/shipment/tracking?awbNo=${encoded}`;
  }
  if (partner.includes("india post")) {
    return `https://www.indiapost.gov.in/_layouts/15/dop.portal.tracking/trackconsignment.aspx`;
  }
  if (partner.includes("ecom")) {
    return `https://ecomexpress.in/tracking/?awb_field=${encoded}`;
  }
  if (partner.includes("trackon")) {
    return `https://www.trackon.in/`;
  }
  return `https://www.google.com/search?q=${encodeURIComponent(`${courierName || "track package"} ${code}`)}`;
}

export function getProductAvailableStock(
  product: { inStock: boolean; stockCount: number } | null | undefined
): number {
  if (!product || !product.inStock) return 0;
  return Math.max(0, Math.round(product.stockCount || 0));
}
