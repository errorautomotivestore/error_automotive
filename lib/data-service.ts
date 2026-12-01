import { SEED_PRODUCTS } from "./seed-products";
import { DEFAULT_CATEGORIES, DEFAULT_STORIES, storeConfig } from "./store-config";
import { getSupabaseClient } from "./supabase-client";
import {
  CategoryItem,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  StoryHighlight,
  UserProfile,
} from "./types";

const PRODUCTS_STORAGE_KEY = "error_auto_products_v4";
const CATEGORIES_STORAGE_KEY = "error_auto_categories_v1";
const ORDERS_STORAGE_KEY = "error_auto_orders_v3";
const STORIES_STORAGE_KEY = "error_auto_stories_v2";
const STORIES_EMPTY_MARKER = "error_auto_stories_cleared_v1";

function markStoriesCleared(cleared: boolean) {
  if (typeof window === "undefined") return;
  try {
    if (cleared) {
      window.localStorage.setItem(STORIES_EMPTY_MARKER, "1");
    } else {
      window.localStorage.removeItem(STORIES_EMPTY_MARKER);
    }
  } catch {
    // Ignore storage errors
  }
}

function readLocalStories(): StoryHighlight[] {
  if (typeof window === "undefined") return DEFAULT_STORIES;
  try {
    if (window.localStorage.getItem(STORIES_EMPTY_MARKER) === "1") {
      return [];
    }
    const raw = window.localStorage.getItem(STORIES_STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(STORIES_STORAGE_KEY, JSON.stringify(DEFAULT_STORIES));
      return DEFAULT_STORIES;
    }
    const parsed = JSON.parse(raw) as StoryHighlight[];
    return Array.isArray(parsed) ? parsed : DEFAULT_STORIES;
  } catch {
    return DEFAULT_STORIES;
  }
}

function writeLocalStories(stories: StoryHighlight[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORIES_STORAGE_KEY, JSON.stringify(stories));
    markStoriesCleared(stories.length === 0);
  } catch {
    // Ignore storage errors
  }
}

export async function fetchStories(): Promise<StoryHighlight[]> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("stories")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (!error && data) {
      if (data.length > 0) {
        const mapped = (data as DbStoryRow[]).map(mapRowToStory);
        writeLocalStories(mapped);
        return mapped;
      }
      // If DB has 0 rows: check whether Admin intentionally deleted all rows
      if (
        typeof window !== "undefined" &&
        window.localStorage.getItem(STORIES_EMPTY_MARKER) === "1"
      ) {
        return [];
      }
    }
  }
  return readLocalStories();
}

export async function saveStory(story: StoryHighlight): Promise<StoryHighlight[]> {
  const supabase = getSupabaseClient();
  if (supabase) {
    // Check if DB is currently empty and we are editing one of the starter highlights
    if (!isUuid(story.id) && story.id.startsWith("story-")) {
      const { count } = await supabase
        .from("stories")
        .select("*", { count: "exact", head: true });

      const existingMatch = DEFAULT_STORIES.find((s) => s.id === story.id);
      if ((count ?? 0) === 0 && existingMatch) {
        // Seed starter highlights into DB with the Admin's edit applied cleanly
        const seedRows = DEFAULT_STORIES.map((d) => {
          const src = d.id === story.id ? story : d;
          return {
            title: src.title,
            badge: src.badge,
            offer_text: src.offerText,
            image: src.image,
            cta_label: src.ctaLabel,
            cta_href: src.ctaHref,
            active: src.active,
            sort_order: src.sortOrder,
          };
        });
        const { data: insertedRows, error: seedErr } = await supabase
          .from("stories")
          .insert(seedRows)
          .select("*");
        if (seedErr) throw new Error(seedErr.message);
        const mapped = ((insertedRows || []) as DbStoryRow[])
          .map(mapRowToStory)
          .sort((a, b) => a.sortOrder - b.sortOrder);
        writeLocalStories(mapped);
        return mapped;
      }
    }

    const payload = {
      ...(isUuid(story.id) ? { id: story.id } : {}),
      title: story.title,
      badge: story.badge,
      offer_text: story.offerText,
      image: story.image,
      cta_label: story.ctaLabel,
      cta_href: story.ctaHref,
      active: story.active,
      sort_order: story.sortOrder,
    };

    const { data, error } = await supabase
      .from("stories")
      .upsert(payload)
      .select("*")
      .single();

    if (error) {
      throw new Error(error.message);
    }

    markStoriesCleared(false);
    const saved = mapRowToStory(data as DbStoryRow);
    const { data: allRows } = await supabase
      .from("stories")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });

    const mapped =
      allRows && allRows.length > 0
        ? (allRows as DbStoryRow[]).map(mapRowToStory)
        : [saved];
    writeLocalStories(mapped);
    return mapped;
  }

  const current = readLocalStories();
  const idx = current.findIndex((s) => s.id === story.id);
  const updated =
    idx >= 0
      ? current.map((s, i) => (i === idx ? story : s))
      : [story, ...current];
  writeLocalStories(updated);
  return updated;
}

export async function deleteStoryById(storyId: string): Promise<StoryHighlight[]> {
  const supabase = getSupabaseClient();
  if (supabase) {
    if (isUuid(storyId)) {
      const { error } = await supabase.from("stories").delete().eq("id", storyId);
      if (error) {
        throw new Error(error.message);
      }
      const { data: remaining } = await supabase
        .from("stories")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });
      const mapped = ((remaining || []) as DbStoryRow[]).map(mapRowToStory);
      writeLocalStories(mapped);
      return mapped;
    }

    // Deleting a starter non-UUID highlight when DB hasn't been seeded yet:
    // Seed the OTHER remaining highlights to DB so this one is cleanly gone!
    const currentLocal = readLocalStories().filter((s) => s.id !== storyId);
    const { count } = await supabase
      .from("stories")
      .select("*", { count: "exact", head: true });

    if ((count ?? 0) === 0 && currentLocal.length > 0) {
      const seedRows = currentLocal.map((src) => ({
        title: src.title,
        badge: src.badge,
        offer_text: src.offerText,
        image: src.image,
        cta_label: src.ctaLabel,
        cta_href: src.ctaHref,
        active: src.active,
        sort_order: src.sortOrder,
      }));
      const { data: insertedRows, error } = await supabase
        .from("stories")
        .insert(seedRows)
        .select("*");
      if (error) throw new Error(error.message);
      const mapped = ((insertedRows || []) as DbStoryRow[])
        .map(mapRowToStory)
        .sort((a, b) => a.sortOrder - b.sortOrder);
      writeLocalStories(mapped);
      return mapped;
    }
  }

  const current = readLocalStories();
  const updated = current.filter((s) => s.id !== storyId);
  writeLocalStories(updated);
  return updated;
}

export async function syncDefaultStoriesToDb(): Promise<StoryHighlight[]> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    writeLocalStories(DEFAULT_STORIES);
    return DEFAULT_STORIES;
  }

  const payload = DEFAULT_STORIES.map((s) => ({
    title: s.title,
    badge: s.badge,
    offer_text: s.offerText,
    image: s.image,
    cta_label: s.ctaLabel,
    cta_href: s.ctaHref,
    active: s.active,
    sort_order: s.sortOrder,
  }));

  const { data, error } = await supabase
    .from("stories")
    .insert(payload)
    .select("*");
  if (error) {
    throw new Error(`Story sync failed: ${error.message}`);
  }
  const mapped = ((data || []) as DbStoryRow[])
    .map(mapRowToStory)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  writeLocalStories(mapped);
  return mapped;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(val?: string | null): boolean {
  return Boolean(val && UUID_REGEX.test(val));
}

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
  user_id: string | null;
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
  payment_status: PaymentStatus;
  razorpay_payment_id: string | null;
  status: OrderStatus;
  created_at: string;
}

interface DbProfileRow {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  address_line: string;
  city: string;
  state: string;
  pincode: string;
  role: "customer" | "admin";
  must_change_password?: boolean;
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
    ...(isUuid(product.id) ? { id: product.id } : {}),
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
    userId: row.user_id || undefined,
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

function mapRowToProfile(row: DbProfileRow): UserProfile {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name || "",
    phone: row.phone || "",
    addressLine: row.address_line || "",
    city: row.city || "",
    state: row.state || "Maharashtra",
    pincode: row.pincode || "",
    role: row.role || "customer",
    mustChangePassword: Boolean(row.must_change_password),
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

function readLocalOrders(): Order[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Order[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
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

export async function fetchUserProfile(userId: string): Promise<UserProfile | null> {
  const supabase = getSupabaseClient();
  if (!supabase || !userId) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (error || !data) {
    return null;
  }
  return mapRowToProfile(data as DbProfileRow);
}

export async function updateUserProfile(
  userId: string,
  patch: Partial<Omit<UserProfile, "id" | "email" | "role" | "createdAt">>
): Promise<UserProfile> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error("Supabase is not configured.");
  }

  const payload = {
    ...(patch.fullName !== undefined ? { full_name: patch.fullName } : {}),
    ...(patch.phone !== undefined ? { phone: patch.phone } : {}),
    ...(patch.addressLine !== undefined ? { address_line: patch.addressLine } : {}),
    ...(patch.city !== undefined ? { city: patch.city } : {}),
    ...(patch.state !== undefined ? { state: patch.state } : {}),
    ...(patch.pincode !== undefined ? { pincode: patch.pincode } : {}),
    ...(patch.mustChangePassword !== undefined
      ? { must_change_password: patch.mustChangePassword }
      : {}),
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("profiles")
    .update(payload)
    .eq("id", userId)
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Failed to save profile.");
  }
  return mapRowToProfile(data as DbProfileRow);
}

export async function fetchCategories(): Promise<CategoryItem[]> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .order("created_at", { ascending: true });
    if (!error && data && data.length > 0) {
      const mapped = (data as DbCategoryRow[]).map(mapRowToCategory);
      writeLocalCategories(mapped);
      return mapped;
    }
  }
  return readLocalCategories();
}

export async function saveCategory(category: CategoryItem): Promise<CategoryItem[]> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("categories")
      .upsert(
        {
          ...(isUuid(category.id) ? { id: category.id } : {}),
          slug: category.slug,
          name: category.name,
          short_name: category.shortName,
          description: category.description,
          image: category.image,
        },
        { onConflict: "slug" }
      )
      .select("*")
      .single();

    if (error) {
      throw new Error(error.message);
    }

    const saved = mapRowToCategory(data as DbCategoryRow);
    const current = await fetchCategories();
    const next = current.some((c) => c.slug === saved.slug)
      ? current.map((c) => (c.slug === saved.slug ? saved : c))
      : [...current, saved];
    writeLocalCategories(next);
    return next;
  }

  const current = readLocalCategories();
  const exists = current.findIndex((c) => c.id === category.id || c.slug === category.slug);
  const updated =
    exists >= 0
      ? current.map((c, idx) => (idx === exists ? category : c))
      : [...current, category];
  writeLocalCategories(updated);
  return updated;
}

export async function deleteCategoryById(categoryId: string): Promise<CategoryItem[]> {
  const current = readLocalCategories();
  const target = current.find((c) => c.id === categoryId);

  const supabase = getSupabaseClient();
  if (supabase && target) {
    const { error } = await supabase.from("categories").delete().eq("slug", target.slug);
    if (error) {
      throw new Error(error.message);
    }
  }

  const updated = current.filter((c) => c.id !== categoryId);
  const next = updated.length > 0 ? updated : DEFAULT_CATEGORIES;
  writeLocalCategories(next);
  return next;
}

export async function fetchProducts(): Promise<Product[]> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });
    if (!error && data && data.length > 0) {
      const mapped = (data as DbProductRow[]).map(mapRowToProduct);
      writeLocalProducts(mapped);
      return mapped;
    }
  }
  return readLocalProducts();
}

export async function saveProduct(product: Product): Promise<Product[]> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("products")
      .upsert(mapProductToRow(product), { onConflict: "slug" })
      .select("*")
      .single();

    if (error) {
      throw new Error(error.message);
    }

    const saved = mapRowToProduct(data as DbProductRow);
    const current = readLocalProducts();
    const existsIndex = current.findIndex(
      (p) => p.id === product.id || p.slug === saved.slug || p.id === saved.id
    );
    const updatedList =
      existsIndex >= 0
        ? current.map((p, i) => (i === existsIndex ? saved : p))
        : [saved, ...current];
    writeLocalProducts(updatedList);
    return updatedList;
  }

  const current = readLocalProducts();
  const existsIndex = current.findIndex((p) => p.id === product.id);
  const updatedList =
    existsIndex >= 0
      ? current.map((p) => (p.id === product.id ? product : p))
      : [product, ...current];
  writeLocalProducts(updatedList);
  return updatedList;
}

export async function deleteProductById(productId: string): Promise<Product[]> {
  const current = readLocalProducts();
  const target = current.find((p) => p.id === productId);

  const supabase = getSupabaseClient();
  if (supabase && target) {
    const query = isUuid(target.id)
      ? supabase.from("products").delete().eq("id", target.id)
      : supabase.from("products").delete().eq("slug", target.slug);
    const { error } = await query;
    if (error) {
      throw new Error(error.message);
    }
  }

  const updatedList = current.filter((p) => p.id !== productId);
  writeLocalProducts(updatedList);
  return updatedList;
}

export async function syncSeedCatalogToDb(): Promise<{
  categoriesCount: number;
  productsCount: number;
}> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error("Supabase is not configured.");
  }

  const catPayload = DEFAULT_CATEGORIES.map((c) => ({
    slug: c.slug,
    name: c.name,
    short_name: c.shortName,
    description: c.description,
    image: c.image,
  }));

  const { error: catErr } = await supabase
    .from("categories")
    .upsert(catPayload, { onConflict: "slug" });
  if (catErr) {
    throw new Error(`Category sync failed: ${catErr.message}`);
  }

  const prodPayload = SEED_PRODUCTS.map((p) => ({
    slug: p.slug,
    sku: p.sku,
    name: p.name,
    category: p.category,
    category_slug: p.categorySlug,
    description: p.description,
    mrp_inr: p.mrpInr,
    sale_price_inr: p.salePriceInr,
    images: p.images,
    variants: p.variants,
    is_flash_deal: p.isFlashDeal,
    flash_deal_ends_at: p.flashDealEndsAt || null,
    rating: p.rating,
    review_count: p.reviewCount,
    in_stock: p.inStock,
    stock_count: p.stockCount,
    badge: p.badge || null,
    specs: p.specs,
  }));

  const { error: prodErr } = await supabase
    .from("products")
    .upsert(prodPayload, { onConflict: "slug" });
  if (prodErr) {
    throw new Error(`Product sync failed: ${prodErr.message}`);
  }

  return {
    categoriesCount: catPayload.length,
    productsCount: prodPayload.length,
  };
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
  }
  return compressImageToDataUrl(file);
}

export async function fetchOrders(
  userId?: string | null,
  isAdmin = false
): Promise<Order[]> {
  const supabase = getSupabaseClient();
  if (supabase) {
    if (!userId && !isAdmin) {
      return readLocalOrders();
    }

    // RLS automatically scopes SELECT to user's own orders (by user_id or verified email), or all orders for Admin
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && data) {
      return (data as DbOrderRow[]).map(mapRowToOrder);
    }
  }
  return readLocalOrders();
}

export async function createOrder(order: Order): Promise<Order> {
  const supabase = getSupabaseClient();
  let savedOrder = order;

  if (supabase) {
    const { data: sessionData } = await supabase.auth.getSession();
    const sessionUserId = sessionData.session?.user?.id || null;

    const payload = {
      user_id: sessionUserId,
      order_number: order.orderNumber,
      customer_name: order.customerName,
      phone: order.phone,
      email: order.email ? order.email.trim().toLowerCase() : null,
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
    };

    if (sessionUserId) {
      const { data, error } = await supabase
        .from("orders")
        .insert(payload)
        .select("*")
        .maybeSingle();
      if (error) {
        throw new Error(error.message);
      }
      if (data) {
        savedOrder = mapRowToOrder(data as DbOrderRow);
      }
    } else {
      // Guest / newly registered unverified user has INSERT-only privilege on orders (no SELECT)
      const { error } = await supabase.from("orders").insert(payload);
      if (error) {
        throw new Error(error.message);
      }
    }
  }

  const current = readLocalOrders();
  writeLocalOrders([savedOrder, ...current]);
  return savedOrder;
}

export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus,
  currentOrders: Order[]
): Promise<Order[]> {
  const supabase = getSupabaseClient();
  if (supabase && isUuid(orderId)) {
    const { error } = await supabase
      .from("orders")
      .update({ status })
      .eq("id", orderId);
    if (error) {
      throw new Error(error.message);
    }
  }

  const updated = currentOrders.map((o) =>
    o.id === orderId ? { ...o, status } : o
  );
  writeLocalOrders(updated);
  return updated;
}

export async function updateOrderPaymentStatus(
  orderId: string,
  paymentStatus: PaymentStatus,
  currentOrders: Order[]
): Promise<Order[]> {
  const supabase = getSupabaseClient();
  if (supabase && isUuid(orderId)) {
    const { error } = await supabase
      .from("orders")
      .update({ payment_status: paymentStatus })
      .eq("id", orderId);
    if (error) {
      throw new Error(error.message);
    }
  }

  const updated = currentOrders.map((o) =>
    o.id === orderId ? { ...o, paymentStatus } : o
  );
  writeLocalOrders(updated);
  return updated;
}

export function isAdminEmail(email?: string | null): boolean {
  return Boolean(
    email && email.trim().toLowerCase() === storeConfig.adminEmail.toLowerCase()
  );
}

interface DbStoryRow {
  id: string;
  title: string;
  badge: string;
  offer_text: string;
  image: string;
  cta_label: string;
  cta_href: string;
  active: boolean;
  sort_order: number;
  created_at: string;
}

function mapRowToStory(row: DbStoryRow): StoryHighlight {
  return {
    id: row.id,
    title: row.title,
    badge: row.badge || "OFFER",
    offerText: row.offer_text || "",
    image: row.image || "/products/splitter.jpg",
    ctaLabel: row.cta_label || "Shop Now",
    ctaHref: row.cta_href || "/products",
    active: row.active ?? true,
    sortOrder: row.sort_order ?? 0,
    createdAt: row.created_at,
  };
}

