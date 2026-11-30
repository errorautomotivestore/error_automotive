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
export type PaymentMethod = "COD" | "RAZORPAY";
export type PaymentStatus = "PENDING" | "PAID";

export interface Order {
  id: string;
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
  createdAt: string;
}

export type SortOption = "featured" | "price-asc" | "price-desc" | "discount";
