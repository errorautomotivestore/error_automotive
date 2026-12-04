import { SEED_PRODUCTS } from "./seed-products";
import {
  DEFAULT_CATEGORIES,
  DEFAULT_COUPONS,
  DEFAULT_STORIES,
  storeConfig,
} from "./store-config";
import { getSupabaseClient } from "./supabase-client";
import {
  CategoryItem,
  Coupon,
  CouponDiscountType,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  StoryHighlight,
  UserProfile,
} from "./types";

const PRODUCTS_STORAGE_KEY = "error_auto_products_v4";
const PRODUCTS_EMPTY_MARKER = "error_auto_products_cleared_v1";
const CATEGORIES_STORAGE_KEY = "error_auto_categories_v1";
const CATEGORIES_EMPTY_MARKER = "error_auto_categories_cleared_v1";
const ORDERS_STORAGE_KEY = "error_auto_orders_v3";
const STORIES_STORAGE_KEY = "error_auto_stories_v2";
const STORIES_EMPTY_MARKER = "error_auto_stories_cleared_v1";
const COUPONS_STORAGE_KEY = "error_auto_coupons_v1";
const COUPONS_EMPTY_MARKER = "error_auto_coupons_cleared_v1";

function setClearedMarker(markerKey: string, cleared: boolean) {
  if (typeof window === "undefined") return;
  try {
    if (cleared) {
      window.localStorage.setItem(markerKey, "1");
    } else {
      window.localStorage.removeItem(markerKey);
    }
  } catch {
    // Ignore storage errors
  }
}

function readLocalCollection<T>(
  storageKey: string,
  emptyMarker: string,
  offlineDefaults: T[]
): T[] {
  const hasSupabase = Boolean(getSupabaseClient());
  if (typeof window === "undefined") {
    return hasSupabase ? [] : offlineDefaults;
  }
  try {
    if (window.localStorage.getItem(emptyMarker) === "1") {
      return [];
    }
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) {
      if (hasSupabase) return [];
      window.localStorage.setItem(storageKey, JSON.stringify(offlineDefaults));
      return offlineDefaults;
    }
    const parsed = JSON.parse(raw) as T[];
    return Array.isArray(parsed) ? parsed : hasSupabase ? [] : offlineDefaults;
  } catch {
    return hasSupabase ? [] : offlineDefaults;
  }
}

function writeLocalCollection<T>(
  storageKey: string,
  emptyMarker: string,
  items: T[]
) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(items));
    setClearedMarker(emptyMarker, items.length === 0);
  } catch {
    // Ignore storage errors
  }
}

function markStoriesCleared(cleared: boolean) {
  setClearedMarker(STORIES_EMPTY_MARKER, cleared);
}

function readLocalStories(): StoryHighlight[] {
  return readLocalCollection(STORIES_STORAGE_KEY, STORIES_EMPTY_MARKER, DEFAULT_STORIES);
}

function writeLocalStories(stories: StoryHighlight[]) {
  writeLocalCollection(STORIES_STORAGE_KEY, STORIES_EMPTY_MARKER, stories);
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
      const mapped = (data as DbStoryRow[]).map(mapRowToStory);
      writeLocalStories(mapped);
      return mapped;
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
  courier_name: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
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
    courierName: row.courier_name || undefined,
    trackingNumber: row.tracking_number || undefined,
    trackingUrl: row.tracking_url || undefined,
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
  return readLocalCollection(
    CATEGORIES_STORAGE_KEY,
    CATEGORIES_EMPTY_MARKER,
    DEFAULT_CATEGORIES
  );
}

function writeLocalCategories(categories: CategoryItem[]) {
  writeLocalCollection(CATEGORIES_STORAGE_KEY, CATEGORIES_EMPTY_MARKER, categories);
}

function readLocalProducts(): Product[] {
  return readLocalCollection(
    PRODUCTS_STORAGE_KEY,
    PRODUCTS_EMPTY_MARKER,
    SEED_PRODUCTS
  );
}

function writeLocalProducts(products: Product[]) {
  writeLocalCollection(PRODUCTS_STORAGE_KEY, PRODUCTS_EMPTY_MARKER, products);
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
    if (!error && data) {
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
    const { data: allRows } = await supabase
      .from("categories")
      .select("*")
      .order("created_at", { ascending: true });
    const next =
      allRows && allRows.length > 0
        ? (allRows as DbCategoryRow[]).map(mapRowToCategory)
        : [saved];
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
  if (supabase) {
    if (isUuid(categoryId)) {
      const { error } = await supabase.from("categories").delete().eq("id", categoryId);
      if (error) throw new Error(error.message);
    } else if (target) {
      const { error } = await supabase.from("categories").delete().eq("slug", target.slug);
      if (error) throw new Error(error.message);
    }
    const { data: remaining } = await supabase
      .from("categories")
      .select("*")
      .order("created_at", { ascending: true });
    const mapped = ((remaining || []) as DbCategoryRow[]).map(mapRowToCategory);
    writeLocalCategories(mapped);
    return mapped;
  }

  const updated = current.filter((c) => c.id !== categoryId);
  writeLocalCategories(updated);
  return updated;
}

export async function fetchProducts(): Promise<Product[]> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });
    if (!error && data) {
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
    const { data: allRows } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });
    const updatedList =
      allRows && allRows.length > 0
        ? (allRows as DbProductRow[]).map(mapRowToProduct)
        : [saved];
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
  if (supabase) {
    if (isUuid(productId)) {
      const { error } = await supabase.from("products").delete().eq("id", productId);
      if (error) throw new Error(error.message);
    } else if (target) {
      const { error } = await supabase.from("products").delete().eq("slug", target.slug);
      if (error) throw new Error(error.message);
    }
    const { data: remaining } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });
    const mapped = ((remaining || []) as DbProductRow[]).map(mapRowToProduct);
    writeLocalProducts(mapped);
    return mapped;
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

async function compressImageForUpload(
  file: File,
  maxWidth = 1080,
  quality = 0.82
): Promise<{ blob: Blob; ext: string; contentType: string; dataUrl: string }> {
  const origExt = (file.name.split(".").pop() || "jpg")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

  if (file.type === "image/svg+xml" || origExt === "svg") {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Failed to read SVG"));
      reader.onload = () => resolve(String(reader.result));
      reader.readAsDataURL(file);
    });
    return {
      blob: file,
      ext: "svg",
      contentType: "image/svg+xml",
      dataUrl,
    };
  }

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
          resolve({
            blob: file,
            ext: origExt || "jpg",
            contentType: file.type || "image/jpeg",
            dataUrl: String(reader.result),
          });
          return;
        }
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL("image/jpeg", quality);
        canvas.toBlob(
          (blob) => {
            resolve({
              blob: blob || file,
              ext: "jpg",
              contentType: "image/jpeg",
              dataUrl,
            });
          },
          "image/jpeg",
          quality
        );
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function uploadProductImage(file: File): Promise<string> {
  const prepared = await compressImageForUpload(file, 1080, 0.82);
  const supabase = getSupabaseClient();
  if (supabase) {
    const filePath = `products/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${prepared.ext}`;
    const { error } = await supabase.storage
      .from("product-images")
      .upload(filePath, prepared.blob, {
        contentType: prepared.contentType,
        cacheControl: "31536000",
        upsert: false,
      });
    if (!error) {
      const { data } = supabase.storage.from("product-images").getPublicUrl(filePath);
      if (data?.publicUrl) {
        return data.publicUrl;
      }
    }
  }
  return prepared.dataUrl;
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
  const existingOrder = currentOrders.find((o) => o.id === orderId);
  const wasPaid = existingOrder?.paymentStatus === "PAID";
  const willBePaid = paymentStatus === "PAID";

  const supabase = getSupabaseClient();
  if (supabase && isUuid(orderId)) {
    const { error } = await supabase
      .from("orders")
      .update({ payment_status: paymentStatus })
      .eq("id", orderId);
    if (error) {
      throw new Error(error.message);
    }
  } else if (existingOrder && wasPaid !== willBePaid) {
    // Offline / non-UUID fallback: adjust local product stock symmetrically
    const deltaSign = willBePaid ? -1 : 1;
    const currentProducts = readLocalProducts();
    const qtyByKey = new Map<string, number>();

    for (const item of existingOrder.items) {
      const k = item.productId || item.sku;
      qtyByKey.set(k, (qtyByKey.get(k) || 0) + item.qty);
    }

    if (deltaSign === -1) {
      for (const p of currentProducts) {
        const needed = (qtyByKey.get(p.id) || 0) + (qtyByKey.get(p.sku) || 0);
        if (needed > 0 && p.stockCount < needed) {
          throw new Error(
            `Not enough stock for ${p.name} (${p.stockCount} left, ${needed} requested)`
          );
        }
      }
    }

    const updatedProducts = currentProducts.map((p) => {
      const byId = qtyByKey.get(p.id) || 0;
      const bySku = p.id === p.sku ? 0 : qtyByKey.get(p.sku) || 0;
      const qtyChange = byId || bySku;
      if (!qtyChange) return p;
      const nextStock = Math.max(0, p.stockCount + deltaSign * qtyChange);
      return {
        ...p,
        stockCount: nextStock,
        inStock: nextStock > 0,
      };
    });
    writeLocalProducts(updatedProducts);
  }

  const updated = currentOrders.map((o) =>
    o.id === orderId ? { ...o, paymentStatus } : o
  );
  writeLocalOrders(updated);
  return updated;
}

export async function updateOrderTracking(
  orderId: string,
  tracking: {
    courierName?: string;
    trackingNumber?: string;
    trackingUrl?: string;
    status?: OrderStatus;
  },
  currentOrders: Order[]
): Promise<Order[]> {
  const cleanCourier = tracking.courierName?.trim() || "";
  const cleanTrackingNo = tracking.trackingNumber?.trim() || "";
  const cleanTrackingUrl = tracking.trackingUrl?.trim() || "";

  const supabase = getSupabaseClient();
  if (supabase && isUuid(orderId)) {
    const payload: Record<string, string | null> = {
      courier_name: cleanCourier || null,
      tracking_number: cleanTrackingNo || null,
      tracking_url: cleanTrackingUrl || null,
    };
    if (tracking.status) {
      payload.status = tracking.status;
    }

    const { error } = await supabase
      .from("orders")
      .update(payload)
      .eq("id", orderId);
    if (error) {
      throw new Error(error.message);
    }
  }

  const updated = currentOrders.map((o) =>
    o.id === orderId
      ? {
          ...o,
          courierName: cleanCourier || undefined,
          trackingNumber: cleanTrackingNo || undefined,
          trackingUrl: cleanTrackingUrl || undefined,
          status: tracking.status || o.status,
        }
      : o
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

interface DbCouponRow {
  id: string;
  code: string;
  description: string;
  discount_type: string;
  discount_value: number;
  min_order_inr: number;
  max_discount_inr: number | null;
  first_order_only: boolean;
  active: boolean;
  created_at: string;
}

export function normalizeCouponCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
}

function mapRowToCoupon(row: DbCouponRow): Coupon {
  return {
    id: row.id,
    code: normalizeCouponCode(row.code),
    description: row.description || "",
    discountType:
      row.discount_type === "flat" ? ("flat" as CouponDiscountType) : "percent",
    discountValue: Number(row.discount_value) || 0,
    minOrderInr: Number(row.min_order_inr) || 0,
    maxDiscountInr:
      row.max_discount_inr !== null && row.max_discount_inr !== undefined
        ? Number(row.max_discount_inr)
        : null,
    firstOrderOnly: Boolean(row.first_order_only),
    active: row.active ?? true,
    createdAt: row.created_at,
  };
}

function markCouponsCleared(cleared: boolean) {
  setClearedMarker(COUPONS_EMPTY_MARKER, cleared);
}

function readLocalCoupons(): Coupon[] {
  return readLocalCollection(COUPONS_STORAGE_KEY, COUPONS_EMPTY_MARKER, DEFAULT_COUPONS);
}

function writeLocalCoupons(coupons: Coupon[]) {
  writeLocalCollection(COUPONS_STORAGE_KEY, COUPONS_EMPTY_MARKER, coupons);
}

export async function fetchCoupons(): Promise<Coupon[]> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("coupons")
      .select("*")
      .order("first_order_only", { ascending: false })
      .order("created_at", { ascending: false });

    if (!error && data) {
      const mapped = (data as DbCouponRow[]).map(mapRowToCoupon);
      writeLocalCoupons(mapped);
      return mapped;
    }
  }
  return readLocalCoupons();
}

export async function saveCoupon(coupon: Coupon): Promise<Coupon[]> {
  const normalizedCode = normalizeCouponCode(coupon.code);
  if (!normalizedCode) {
    throw new Error("Coupon code must contain letters or numbers.");
  }

  const sanitized: Coupon = {
    ...coupon,
    code: normalizedCode,
    discountValue: Math.max(1, Math.round(coupon.discountValue)),
    minOrderInr: Math.max(0, Math.round(coupon.minOrderInr || 0)),
    maxDiscountInr:
      coupon.maxDiscountInr && coupon.maxDiscountInr > 0
        ? Math.round(coupon.maxDiscountInr)
        : null,
  };

  const supabase = getSupabaseClient();
  if (supabase) {
    if (!isUuid(sanitized.id) && sanitized.id.startsWith("cpn-")) {
      const { count } = await supabase
        .from("coupons")
        .select("*", { count: "exact", head: true });

      const existingMatch = DEFAULT_COUPONS.find((c) => c.id === sanitized.id);
      if ((count ?? 0) === 0 && existingMatch) {
        const seedRows = DEFAULT_COUPONS.map((d) => {
          const src = d.id === sanitized.id ? sanitized : d;
          return {
            code: normalizeCouponCode(src.code),
            description: src.description,
            discount_type: src.discountType,
            discount_value: src.discountValue,
            min_order_inr: src.minOrderInr,
            max_discount_inr: src.maxDiscountInr ?? null,
            first_order_only: src.firstOrderOnly,
            active: src.active,
          };
        });
        const { data: insertedRows, error: seedErr } = await supabase
          .from("coupons")
          .upsert(seedRows, { onConflict: "code" })
          .select("*");
        if (seedErr) throw new Error(seedErr.message);
        const mapped = ((insertedRows || []) as DbCouponRow[]).map(mapRowToCoupon);
        writeLocalCoupons(mapped);
        return mapped;
      }
    }

    const payload = {
      ...(isUuid(sanitized.id) ? { id: sanitized.id } : {}),
      code: sanitized.code,
      description: sanitized.description,
      discount_type: sanitized.discountType,
      discount_value: sanitized.discountValue,
      min_order_inr: sanitized.minOrderInr,
      max_discount_inr: sanitized.maxDiscountInr ?? null,
      first_order_only: sanitized.firstOrderOnly,
      active: sanitized.active,
    };

    const { data, error } = isUuid(sanitized.id)
      ? await supabase
          .from("coupons")
          .upsert(payload, { onConflict: "id" })
          .select("*")
          .single()
      : await supabase
          .from("coupons")
          .upsert(payload, { onConflict: "code" })
          .select("*")
          .single();

    if (error) {
      throw new Error(error.message);
    }

    markCouponsCleared(false);
    const saved = mapRowToCoupon(data as DbCouponRow);
    const { data: allRows } = await supabase
      .from("coupons")
      .select("*")
      .order("first_order_only", { ascending: false })
      .order("created_at", { ascending: false });

    const mapped =
      allRows && allRows.length > 0
        ? (allRows as DbCouponRow[]).map(mapRowToCoupon)
        : [saved];
    writeLocalCoupons(mapped);
    return mapped;
  }

  const current = readLocalCoupons();
  const idx = current.findIndex(
    (c) => c.id === sanitized.id || normalizeCouponCode(c.code) === normalizedCode
  );
  const updated =
    idx >= 0
      ? current.map((c, i) => (i === idx ? sanitized : c))
      : [sanitized, ...current];
  writeLocalCoupons(updated);
  return updated;
}

export async function deleteCouponById(couponId: string): Promise<Coupon[]> {
  const supabase = getSupabaseClient();
  if (supabase) {
    if (isUuid(couponId)) {
      const { error } = await supabase.from("coupons").delete().eq("id", couponId);
      if (error) {
        throw new Error(error.message);
      }
      const { data: remaining } = await supabase
        .from("coupons")
        .select("*")
        .order("first_order_only", { ascending: false })
        .order("created_at", { ascending: false });
      const mapped = ((remaining || []) as DbCouponRow[]).map(mapRowToCoupon);
      writeLocalCoupons(mapped);
      return mapped;
    }

    const currentLocal = readLocalCoupons().filter((c) => c.id !== couponId);
    const { count } = await supabase
      .from("coupons")
      .select("*", { count: "exact", head: true });

    if ((count ?? 0) === 0 && currentLocal.length > 0) {
      const seedRows = currentLocal.map((src) => ({
        code: normalizeCouponCode(src.code),
        description: src.description,
        discount_type: src.discountType,
        discount_value: src.discountValue,
        min_order_inr: src.minOrderInr,
        max_discount_inr: src.maxDiscountInr ?? null,
        first_order_only: src.firstOrderOnly,
        active: src.active,
      }));
      const { data: insertedRows, error } = await supabase
        .from("coupons")
        .upsert(seedRows, { onConflict: "code" })
        .select("*");
      if (error) throw new Error(error.message);
      const mapped = ((insertedRows || []) as DbCouponRow[]).map(mapRowToCoupon);
      writeLocalCoupons(mapped);
      return mapped;
    }
  }

  const current = readLocalCoupons();
  const updated = current.filter((c) => c.id !== couponId);
  writeLocalCoupons(updated);
  return updated;
}

export async function syncDefaultCouponsToDb(): Promise<Coupon[]> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    writeLocalCoupons(DEFAULT_COUPONS);
    return DEFAULT_COUPONS;
  }

  const payload = DEFAULT_COUPONS.map((c) => ({
    code: normalizeCouponCode(c.code),
    description: c.description,
    discount_type: c.discountType,
    discount_value: c.discountValue,
    min_order_inr: c.minOrderInr,
    max_discount_inr: c.maxDiscountInr ?? null,
    first_order_only: c.firstOrderOnly,
    active: c.active,
  }));

  const { data, error } = await supabase
    .from("coupons")
    .upsert(payload, { onConflict: "code" })
    .select("*");
  if (error) {
    throw new Error(`Coupon sync failed: ${error.message}`);
  }
  const mapped = ((data || []) as DbCouponRow[]).map(mapRowToCoupon);
  writeLocalCoupons(mapped);
  return mapped;
}

function normalizePhoneTail10(phone?: string | null): string {
  const digits = (phone || "").replace(/[^\d]/g, "");
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export function isFirstTimeCustomerLocally(
  orders: Order[],
  isSignedIn: boolean,
  email?: string,
  phone?: string
): boolean {
  if (isSignedIn) {
    return orders.length === 0;
  }
  const normEmail = (email || "").trim().toLowerCase();
  const normPhone = normalizePhoneTail10(phone);

  if (!normEmail && !normPhone) {
    return orders.length === 0;
  }

  const matched = orders.some((o) => {
    const emailMatch =
      Boolean(normEmail) &&
      Boolean(o.email) &&
      o.email!.trim().toLowerCase() === normEmail;
    const phoneMatch =
      normPhone.length === 10 &&
      normalizePhoneTail10(o.phone) === normPhone;
    return emailMatch || phoneMatch;
  });

  return !matched;
}

export async function checkFirstOrderEligibility(
  email?: string,
  phone?: string,
  localOrders: Order[] = [],
  isSignedIn = false
): Promise<{ eligible: boolean; reason?: string }> {
  if (!isFirstTimeCustomerLocally(localOrders, isSignedIn, email, phone)) {
    return {
      eligible: false,
      reason: "This coupon is valid only for a customer's very first order.",
    };
  }

  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase.rpc("is_first_time_buyer", {
      p_email: (email || "").trim().toLowerCase(),
      p_phone: normalizePhoneTail10(phone),
    });
    if (!error && typeof data === "boolean" && !data) {
      return {
        eligible: false,
        reason:
          "A previous order was found for this account, email, or WhatsApp number.",
      };
    }
  }

  return { eligible: true };
}

