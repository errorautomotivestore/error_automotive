export interface CategoryItem {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  description: string;
  image: string;
  accent?: string;
}

export interface ProductVariant {
  id: string;
  label: string;
  group: "Color" | "Size" | "Finish" | "Spec";
  priceDeltaInr?: number;
  inStock?: boolean;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  slug: string;
  sku: string;
  name: string;
  category: string;
  categorySlug: string;
  description: string;
  mrpInr: number;
  salePriceInr: number;
  images: string[];
  variants: ProductVariant[];
  isFlashDeal: boolean;
  flashDealEndsAt?: string;
  rating: number;
  reviewCount: number;
  inStock: boolean;
  stockCount: number;
  badge?: string;
  specs: ProductSpec[];
  createdAt?: string;
}

export interface CartItem {
  key: string; // productId + "::" + variantLabel
  productId: string;
  slug: string;
  sku: string;
  name: string;
  category: string;
  image: string;
  variantLabel: string;
  priceInr: number;
  mrpInr: number;
  qty: number;
}

export type OrderStatus = "Confirmed" | "Packed" | "Dispatched" | "Delivered";
export type PaymentMethod = "WHATSAPP_UPI" | "RAZORPAY" | "COD";
export type PaymentStatus = "PENDING" | "PAID";
export type UserRole = "customer" | "admin";

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  addressLine: string;
  city: string;
  state: string;
  pincode: string;
  role: UserRole;
  mustChangePassword?: boolean;
  createdAt?: string;
}

export interface Order {
  id: string;
  userId?: string;
  orderNumber: string;
  customerName: string;
  phone: string;
  email?: string;
  addressLine: string;
  city: string;
  state: string;
  pincode: string;
  items: CartItem[];
  subtotalInr: number;
  discountInr: number;
  shippingInr: number;
  totalInr: number;
  couponCode?: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  razorpayPaymentId?: string;
  status: OrderStatus;
  courierName?: string;
  trackingNumber?: string;
  trackingUrl?: string;
  createdAt: string;
}

export type SortOption = "featured" | "price-asc" | "price-desc" | "discount";

export interface StoryHighlight {
  id: string;
  title: string;
  badge: string;
  offerText: string;
  image: string;
  ctaLabel: string;
  ctaHref: string;
  active: boolean;
  sortOrder: number;
  createdAt?: string;
}

export type CouponDiscountType = "percent" | "flat";

export interface Coupon {
  id: string;
  code: string;
  description: string;
  discountType: CouponDiscountType;
  discountValue: number;
  minOrderInr: number;
  maxDiscountInr?: number | null;
  firstOrderOnly: boolean;
  active: boolean;
  createdAt?: string;
}
