import { SEED_PRODUCTS } from "./seed-products";
import { DEFAULT_CATEGORIES } from "./store-config";
import { getSupabaseClient } from "./supabase-client";
import { CategoryItem, Order, OrderStatus, Product } from "./types";

const PRODUCTS_STORAGE_KEY = "error_auto_products_v4";
const CATEGORIES_STORAGE_KEY = "error_auto_categories_v1";
const ORDERS_STORAGE_KEY = "error_auto_orders_v2";

interface DbCategoryRow {
  id: string;
  slug: string;
  name: string;
  short_name: string;
  description: string;
  image: string;
}

interface DbProductRow {
  id: string;
  slug: string;
  sku: string;
  name: string;
  category: string;
  category_slug: string;
  description: string;
  mrp_inr: number;
  sale_price_inr: number;
  images: string[];
  variants: Product["variants"];
  is_flash_deal: boolean;
  flash_deal_ends_at: string | null;
  rating: number;
  review_count: number;
  in_stock: boolean;
  stock_count: number;
  badge: string | null;
  specs: Product["specs"];
  created_at: string;
}

interface DbOrderRow {
  id: string;
  order_number: string;
  customer_name: string;
  phone: string;
  email: string | null;
  address_line: string;
  city: string;
  state: string;
  pincode: string;
  items: Order["items"];
  subtotal_inr: number;
  discount_inr: number;
  shipping_inr: number;
  total_inr: number;
  coupon_code: string | null;
  payment_method: Order["paymentMethod"];
  payment_status: Order["paymentStatus"];
  razorpay_payment_id: string | null;
  status: OrderStatus;
  created_at: string;
}

function mapRowToCategory(row: DbCategoryRow): CategoryItem {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    shortName: row.short_name,
    description: row.description,
    image: row.image || "/products/splitter.jpg",
  };
}

function mapRowToProduct(row: DbProductRow): Product {
  return {
    id: row.id,
    slug: row.slug,
    sku: row.sku,
    name: row.name,
    category: row.category,
    categorySlug: row.category_slug,
    description: row.description,
    mrpInr: row.mrp_inr,
    salePriceInr: row.sale_price_inr,
    images: row.images || [],
    variants: row.variants || [],
    isFlashDeal: row.is_flash_deal,
    flashDealEndsAt: row.flash_deal_ends_at || undefined,
    rating: Number(row.rating) || 4.8,
    reviewCount: row.review_count || 0,
    inStock: row.in_stock,
    stockCount: row.stock_count ?? 10,
    badge: row.badge || undefined,
    specs: row.specs || [],
    createdAt: row.created_at,
  };
}

function mapProductToRow(product: Product) {
  return {
    id: product.id.startsWith("prod-") ? undefined : product.id,
    slug: product.slug,
    sku: product.sku,
    name: product.name,
    category: product.category,
    category_slug: product.categorySlug,
    description: product.description,
    mrp_inr: product.mrpInr,
    sale_price_inr: product.salePriceInr,
    images: product.images,
    variants: product.variants,
    is_flash_deal: product.isFlashDeal,
    flash_deal_ends_at: product.flashDealEndsAt || null,
    rating: product.rating,
    review_count: product.reviewCount,
    in_stock: product.inStock,
    stock_count: product.stockCount,
    badge: product.badge || null,
    specs: product.specs,
  };
}

function mapRowToOrder(row: DbOrderRow): Order {
  return {
    id: row.id,
    orderNumber: row.order_number,
    customerName: row.customer_name,
    phone: row.phone,
    email: row.email || undefined,
    addressLine: row.address_line,
    city: row.city,
    state: row.state,
    pincode: row.pincode,
    items: row.items || [],
    subtotalInr: row.subtotal_inr,
    discountInr: row.discount_inr,
    shippingInr: row.shipping_inr,
    totalInr: row.total_inr,
    couponCode: row.coupon_code || undefined,
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    razorpayPaymentId: row.razorpay_payment_id || undefined,
    status: row.status,
    createdAt: row.created_at,
  };
}

function readLocalCategories(): CategoryItem[] {
  if (typeof window === "undefined") return DEFAULT_CATEGORIES;
  try {
    const raw = window.localStorage.getItem(CATEGORIES_STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(DEFAULT_CATEGORIES));
      return DEFAULT_CATEGORIES;
    }
    const parsed = JSON.parse(raw) as CategoryItem[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_CATEGORIES;
  } catch {
    return DEFAULT_CATEGORIES;
  }
}

function writeLocalCategories(categories: CategoryItem[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(categories));
  } catch {
    // Ignore storage quota errors
  }
}

function readLocalProducts(): Product[] {
  if (typeof window === "undefined") return SEED_PRODUCTS;
  try {
    const raw = window.localStorage.getItem(PRODUCTS_STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(SEED_PRODUCTS));
      return SEED_PRODUCTS;
    }
    const parsed = JSON.parse(raw) as Product[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : SEED_PRODUCTS;
  } catch {
    return SEED_PRODUCTS;
  }
}

function writeLocalProducts(products: Product[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(products));
  } catch {
    // Ignore storage quota errors
  }
}

const DEFAULT_SAMPLE_ORDERS: Order[] = [
  {
    id: "ord-sample-01",
    orderNumber: "ERR-849201",
    customerName: "Aarav Mehta",
    phone: "9820112233",
    email: "aarav.m@example.in",
    addressLine: "402 Torque Residency, Link Road, Andheri West",
    city: "Mumbai",
    state: "Maharashtra",
    pincode: "400053",
    items: [
      {
        key: "prod-01::Piano Gloss Black",
        productId: "prod-01",
        slug: "double-chin-gloss-front-splitter-lip",
        sku: "ERR-KIT-001",
        name: "Double-Chin Front Splitter Lip (Gloss Black)",
        category: "Body Kits & Exterior",
        image: "/products/splitter.jpg",
        variantLabel: "Piano Gloss Black",
        priceInr: 2899,
        mrpInr: 4999,
        qty: 1,
      },
    ],
    subtotalInr: 2899,
    discountInr: 290,
    shippingInr: 0,
    totalInr: 2609,
    couponCode: "ERROR10",
    paymentMethod: "COD",
    paymentStatus: "PENDING",
    status: "Packed",
    createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
  },
];

function readLocalOrders(): Order[] {
  if (typeof window === "undefined") return DEFAULT_SAMPLE_ORDERS;
  try {
    const raw = window.localStorage.getItem(ORDERS_STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(DEFAULT_SAMPLE_ORDERS));
      return DEFAULT_SAMPLE_ORDERS;
    }
    const parsed = JSON.parse(raw) as Order[];
    return Array.isArray(parsed) ? parsed : DEFAULT_SAMPLE_ORDERS;
  } catch {
    return DEFAULT_SAMPLE_ORDERS;
  }
}

function writeLocalOrders(orders: Order[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
  } catch {
    // Ignore storage quota errors
  }
}

export async function fetchCategories(): Promise<CategoryItem[]> {
  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .order("created_at", { ascending: true });
      if (!error && data && data.length > 0) {
        const mapped = (data as DbCategoryRow[]).map(mapRowToCategory);
        writeLocalCategories(mapped);
        return mapped;
      }
    } catch {
      // Fallback to local categories
    }
  }
  return readLocalCategories();
}

export async function saveCategory(category: CategoryItem): Promise<CategoryItem[]> {
  const current = readLocalCategories();
  const exists = current.findIndex((c) => c.id === category.id || c.slug === category.slug);
  const updated =
    exists >= 0
      ? current.map((c, idx) => (idx === exists ? category : c))
      : [...current, category];
  writeLocalCategories(updated);

  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      await supabase.from("categories").upsert(
        {
          slug: category.slug,
          name: category.name,
          short_name: category.shortName,
          description: category.description,
          image: category.image,
        },
        { onConflict: "slug" }
      );
    } catch {
      // Saved locally
    }
  }
  return updated;
}

export async function deleteCategoryById(categoryId: string): Promise<CategoryItem[]> {
  const current = readLocalCategories();
  const target = current.find((c) => c.id === categoryId);
  const updated = current.filter((c) => c.id !== categoryId);
  const next = updated.length > 0 ? updated : DEFAULT_CATEGORIES;
  writeLocalCategories(next);

  const supabase = getSupabaseClient();
  if (supabase && target) {
    try {
      await supabase.from("categories").delete().eq("slug", target.slug);
    } catch {
      // Already deleted locally
    }
  }
  return next;
}

export async function fetchProducts(): Promise<Product[]> {
  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .order("created_at", { ascending: false });
      if (!error && data && data.length > 0) {
        const mapped = (data as DbProductRow[]).map(mapRowToProduct);
        writeLocalProducts(mapped);
        return mapped;
      }
    } catch {
      // Fallback to local seed
    }
  }
  return readLocalProducts();
}

export async function saveProduct(product: Product): Promise<Product[]> {
  const current = readLocalProducts();
  const existsIndex = current.findIndex((p) => p.id === product.id);
  const updatedList =
    existsIndex >= 0
      ? current.map((p) => (p.id === product.id ? product : p))
      : [product, ...current];
  writeLocalProducts(updatedList);

  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      await supabase.from("products").upsert(mapProductToRow(product), { onConflict: "slug" });
    } catch {
      // Already saved locally
    }
  }
  return updatedList;
}

export async function deleteProductById(productId: string): Promise<Product[]> {
  const current = readLocalProducts();
  const target = current.find((p) => p.id === productId);
  const updatedList = current.filter((p) => p.id !== productId);
  writeLocalProducts(updatedList);

  const supabase = getSupabaseClient();
  if (supabase && target) {
    try {
      await supabase.from("products").delete().eq("slug", target.slug);
    } catch {
      // Already deleted locally
    }
  }
  return updatedList;
}

function compressImageToDataUrl(file: File, maxWidth = 1000, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image"));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function uploadProductImage(file: File): Promise<string> {
  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
      const filePath = `products/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await supabase.storage
        .from("product-images")
        .upload(filePath, file, { cacheControl: "3600", upsert: false });
      if (!error) {
        const { data } = supabase.storage.from("product-images").getPublicUrl(filePath);
        if (data?.publicUrl) {
          return data.publicUrl;
        }
      }
    } catch {
      // Fall back to compressed local data URL
    }
  }
  return compressImageToDataUrl(file);
}

export async function fetchOrders(): Promise<Order[]> {
  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false });
      if (!error && data) {
        const mapped = (data as DbOrderRow[]).map(mapRowToOrder);
        writeLocalOrders(mapped);
        return mapped;
      }
    } catch {
      // Fallback to local orders
    }
  }
  return readLocalOrders();
}

export async function createOrder(order: Order): Promise<Order> {
  const current = readLocalOrders();
  const updated = [order, ...current];
  writeLocalOrders(updated);

  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      await supabase.from("orders").insert({
        order_number: order.orderNumber,
        customer_name: order.customerName,
        phone: order.phone,
        email: order.email || null,
        address_line: order.addressLine,
        city: order.city,
        state: order.state,
        pincode: order.pincode,
        items: order.items,
        subtotal_inr: order.subtotalInr,
        discount_inr: order.discountInr,
        shipping_inr: order.shippingInr,
        total_inr: order.totalInr,
        coupon_code: order.couponCode || null,
        payment_method: order.paymentMethod,
        payment_status: order.paymentStatus,
        razorpay_payment_id: order.razorpayPaymentId || null,
        status: order.status,
      });
    } catch {
      // Already saved locally
    }
  }
  return order;
}

export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<Order[]> {
  const current = readLocalOrders();
  const updated = current.map((o) => (o.id === orderId ? { ...o, status } : o));
  writeLocalOrders(updated);

  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      await supabase.from("orders").update({ status }).eq("id", orderId);
    } catch {
      // Already updated locally
    }
  }
  return updated;
}
