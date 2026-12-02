"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { User } from "@supabase/supabase-js";
import {
  createOrder,
  deleteCategoryById,
  deleteProductById,
  deleteStoryById,
  fetchCategories,
  fetchOrders,
  fetchProducts,
  fetchStories,
  fetchUserProfile,
  isAdminEmail,
  saveCategory,
  saveProduct,
  saveStory,
  syncDefaultStoriesToDb,
  syncSeedCatalogToDb,
  updateOrderPaymentStatus,
  updateOrderStatus,
} from "@/lib/data-service";
import { SEED_PRODUCTS } from "@/lib/seed-products";
import { DEFAULT_CATEGORIES, DEFAULT_STORIES, storeConfig } from "@/lib/store-config";
import { getSupabaseClient } from "@/lib/supabase-client";
import {
  CartItem,
  CategoryItem,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  SortOption,
  StoryHighlight,
  UserProfile,
} from "@/lib/types";

const CART_STORAGE_KEY = "error_auto_cart_v1";
const COUPON_STORAGE_KEY = "error_auto_coupon_v1";

interface StoreContextValue {
  user: User | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  authLoading: boolean;
  categories: CategoryItem[];
  products: Product[];
  stories: StoryHighlight[];
  orders: Order[];
  cart: CartItem[];
  searchQuery: string;
  selectedCategorySlug: string;
  sortBy: SortOption;
  flashOnly: boolean;
  inStockOnly: boolean;
  maxPriceInr: number | null;
  filterSheetMode: "filter" | "sort";
  appliedCoupon: string;
  isCartOpen: boolean;
  isFilterOpen: boolean;
  isMenuOpen: boolean;
  toastMessage: string | null;
  subtotalInr: number;
  discountInr: number;
  shippingInr: number;
  totalInr: number;
  totalItems: number;
  freeShippingRemaining: number;
  setSearchQuery: (q: string) => void;
  setSelectedCategorySlug: (slug: string) => void;
  setSortBy: (sort: SortOption) => void;
  setFlashOnly: (val: boolean) => void;
  setInStockOnly: (val: boolean) => void;
  setMaxPriceInr: (val: number | null) => void;
  setFilterSheetMode: (mode: "filter" | "sort") => void;
  openFilterSheet: (mode?: "filter" | "sort") => void;
  resetAllFilters: () => void;
  setIsCartOpen: (open: boolean) => void;
  setIsFilterOpen: (open: boolean) => void;
  setIsMenuOpen: (open: boolean) => void;
  addToCart: (
    product: Product,
    variantLabel?: string,
    priceOverride?: number,
    openSheet?: boolean
  ) => void;
  updateCartQty: (key: string, qty: number) => void;
  removeFromCart: (key: string) => void;
  clearCart: () => void;
  applyCoupon: (code: string) => { ok: boolean; message: string };
  removeCoupon: () => void;
  placeOrder: (order: Order) => Promise<Order>;
  upsertProduct: (product: Product) => Promise<void>;
  removeProduct: (productId: string) => Promise<void>;
  upsertCategory: (category: CategoryItem) => Promise<void>;
  removeCategory: (categoryId: string) => Promise<void>;
  upsertStory: (story: StoryHighlight) => Promise<void>;
  removeStory: (storyId: string) => Promise<void>;
  restoreDefaultStories: () => Promise<void>;
  changeOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  changeOrderPaymentStatus: (
    orderId: string,
    paymentStatus: PaymentStatus
  ) => Promise<void>;
  syncDefaultCatalog: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshData: () => Promise<void>;
  showToast: (msg: string) => void;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [categories, setCategories] = useState<CategoryItem[]>(DEFAULT_CATEGORIES);
  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [stories, setStories] = useState<StoryHighlight[]>(DEFAULT_STORIES);
  const [orders, setOrders] = useState<Order[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategorySlug, setSelectedCategorySlug] = useState("all");
  const [sortBy, setSortBy] = useState<SortOption>("featured");
  const [flashOnly, setFlashOnly] = useState(false);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [maxPriceInr, setMaxPriceInr] = useState<number | null>(null);
  const [filterSheetMode, setFilterSheetMode] = useState<"filter" | "sort">("filter");
  const [appliedCoupon, setAppliedCoupon] = useState("");
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const openFilterSheet = useCallback((mode: "filter" | "sort" = "filter") => {
    setFilterSheetMode(mode);
    setIsFilterOpen(true);
  }, []);

  const resetAllFilters = useCallback(() => {
    setSelectedCategorySlug("all");
    setSortBy("featured");
    setFlashOnly(false);
    setInStockOnly(false);
    setMaxPriceInr(null);
    setSearchQuery("");
  }, []);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const isAdmin = useMemo(
    () => Boolean(profile?.role === "admin" || isAdminEmail(user?.email)),
    [profile?.role, user?.email]
  );

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 3200);
    return () => clearTimeout(t);
  }, [toastMessage]);

  const loadSessionAndCatalog = useCallback(async (activeUser: User | null) => {
    const [loadedCategories, loadedProducts, loadedStories] = await Promise.all([
      fetchCategories(),
      fetchProducts(),
      fetchStories(),
    ]);
    setCategories(loadedCategories);
    setProducts(loadedProducts);
    setStories(loadedStories);

    if (activeUser) {
      const prof = await fetchUserProfile(activeUser.id);
      setProfile(prof);
      const adminFlag = Boolean(
        prof?.role === "admin" || isAdminEmail(activeUser.email)
      );
      const loadedOrders = await fetchOrders(activeUser.id, adminFlag);
      setOrders(loadedOrders);
    } else {
      setProfile(null);
      const localGuestOrders = await fetchOrders(null, false);
      setOrders(localGuestOrders);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!user) return;
    const prof = await fetchUserProfile(user.id);
    setProfile(prof);
  }, [user]);

  const refreshData = useCallback(async () => {
    await loadSessionAndCatalog(user);
  }, [loadSessionAndCatalog, user]);

  useEffect(() => {
    try {
      const savedCart = window.localStorage.getItem(CART_STORAGE_KEY);
      if (savedCart) setCart(JSON.parse(savedCart));
      const savedCoupon = window.localStorage.getItem(COUPON_STORAGE_KEY);
      if (savedCoupon) setAppliedCoupon(savedCoupon);
    } catch {
      // Ignore malformed storage
    }
    setHydrated(true);

    const supabase = getSupabaseClient();
    if (!supabase) {
      setAuthLoading(false);
      void loadSessionAndCatalog(null);
      return;
    }

    let mounted = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        const sessionUser = data.session?.user ?? null;
        setUser(sessionUser);
        setAuthLoading(false);
        void loadSessionAndCatalog(sessionUser);
      })
      .catch(() => {
        if (!mounted) return;
        setAuthLoading(false);
        void loadSessionAndCatalog(null);
      });

    const { data: authSub } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!mounted) return;
        const nextUser = session?.user ?? null;
        setUser(nextUser);
        setAuthLoading(false);
        void loadSessionAndCatalog(nextUser);
      }
    );

    return () => {
      mounted = false;
      authSub.subscription.unsubscribe();
    };
  }, [loadSessionAndCatalog]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage errors
    }
  }, [cart, hydrated]);

  const signOut = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setProfile(null);
    showToast("Signed out");
  }, [showToast]);

  const addToCart = useCallback(
    (
      product: Product,
      variantLabel?: string,
      priceOverride?: number,
      openSheet = true
    ) => {
      const chosenVariant =
        variantLabel || product.variants[0]?.label || "Standard";
      const variantObj = product.variants.find((v) => v.label === chosenVariant);
      const unitPrice =
        priceOverride ?? product.salePriceInr + (variantObj?.priceDeltaInr || 0);
      const key = `${product.id}::${chosenVariant}`;

      setCart((prev) => {
        const existing = prev.find((i) => i.key === key);
        if (existing) {
          return prev.map((i) => (i.key === key ? { ...i, qty: i.qty + 1 } : i));
        }
        return [
          ...prev,
          {
            key,
            productId: product.id,
            slug: product.slug,
            sku: product.sku,
            name: product.name,
            category: product.category,
            image: product.images[0] || "/logo.png",
            variantLabel: chosenVariant,
            priceInr: unitPrice,
            mrpInr: product.mrpInr + (variantObj?.priceDeltaInr || 0),
            qty: 1,
          },
        ];
      });

      showToast(`Added ${product.name.slice(0, 28)}... to Bag`);
      if (openSheet) setIsCartOpen(true);
    },
    [showToast]
  );

  const updateCartQty = useCallback((key: string, qty: number) => {
    setCart((prev) => {
      if (qty <= 0) return prev.filter((item) => item.key !== key);
      return prev.map((item) => (item.key === key ? { ...item, qty } : item));
    });
  }, []);

  const removeFromCart = useCallback((key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedCoupon("");
    try {
      window.localStorage.removeItem(COUPON_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const applyCoupon = useCallback((rawCode: string) => {
    const code = rawCode.trim().toUpperCase();
    if (!code) return { ok: false, message: "Enter a coupon code" };
    if (code === storeConfig.defaultCoupon) {
      setAppliedCoupon(code);
      try {
        window.localStorage.setItem(COUPON_STORAGE_KEY, code);
      } catch {
        // Ignore
      }
      return {
        ok: true,
        message: `${code} applied! ${storeConfig.defaultCouponDiscountPercent}% instant off unlocked.`,
      };
    }
    return {
      ok: false,
      message: `Invalid code. Try ${storeConfig.defaultCoupon} for ${storeConfig.defaultCouponDiscountPercent}% off.`,
    };
  }, []);

  const removeCoupon = useCallback(() => {
    setAppliedCoupon("");
    try {
      window.localStorage.removeItem(COUPON_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const subtotalInr = useMemo(
    () => cart.reduce((sum, item) => sum + item.priceInr * item.qty, 0),
    [cart]
  );

  const discountInr = useMemo(() => {
    if (appliedCoupon === storeConfig.defaultCoupon && subtotalInr > 0) {
      return Math.round(
        (subtotalInr * storeConfig.defaultCouponDiscountPercent) / 100
      );
    }
    return 0;
  }, [appliedCoupon, subtotalInr]);

  const afterDiscount = Math.max(0, subtotalInr - discountInr);

  const shippingInr = useMemo(() => {
    if (cart.length === 0) return 0;
    return afterDiscount >= storeConfig.freeShippingThresholdInr
      ? 0
      : storeConfig.standardShippingInr;
  }, [afterDiscount, cart.length]);

  const totalInr = afterDiscount + shippingInr;
  const totalItems = useMemo(
    () => cart.reduce((sum, item) => sum + item.qty, 0),
    [cart]
  );

  const freeShippingRemaining = Math.max(
    0,
    storeConfig.freeShippingThresholdInr - afterDiscount
  );

  const placeOrder = useCallback(
    async (order: Order) => {
      try {
        const orderWithUser: Order = {
          ...order,
          userId: order.userId || user?.id,
        };
        const saved = await createOrder(orderWithUser);
        setOrders((prev) => [saved, ...prev]);
        return saved;
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Could not save order to DB.";
        showToast(msg);
        throw err;
      }
    },
    [showToast, user?.id]
  );

  const upsertProduct = useCallback(
    async (product: Product) => {
      try {
        const updated = await saveProduct(product);
        setProducts(updated);
        showToast(`Saved to DB: ${product.name}`);
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Failed to save product to DB.";
        showToast(msg);
        throw err;
      }
    },
    [showToast]
  );

  const removeProduct = useCallback(
    async (productId: string) => {
      try {
        const updated = await deleteProductById(productId);
        setProducts(updated);
        showToast("Product removed from DB");
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Failed to delete product from DB.";
        showToast(msg);
        throw err;
      }
    },
    [showToast]
  );

  const upsertCategory = useCallback(
    async (category: CategoryItem) => {
      try {
        const updated = await saveCategory(category);
        setCategories(updated);
        showToast(`Saved category to DB: ${category.name}`);
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Failed to save category to DB.";
        showToast(msg);
        throw err;
      }
    },
    [showToast]
  );

  const removeCategory = useCallback(
    async (categoryId: string) => {
      try {
        const updated = await deleteCategoryById(categoryId);
        setCategories(updated);
        showToast("Category removed from DB");
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Failed to delete category.";
        showToast(msg);
        throw err;
      }
    },
    [showToast]
  );

  const upsertStory = useCallback(
    async (story: StoryHighlight) => {
      try {
        const updated = await saveStory(story);
        setStories(updated);
        showToast(`Saved highlight: ${story.title}`);
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Failed to save story highlight.";
        showToast(msg);
        throw err;
      }
    },
    [showToast]
  );

  const removeStory = useCallback(
    async (storyId: string) => {
      try {
        const updated = await deleteStoryById(storyId);
        setStories(updated);
        showToast("Highlight removed");
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Failed to delete highlight.";
        showToast(msg);
        throw err;
      }
    },
    [showToast]
  );

  const restoreDefaultStories = useCallback(async () => {
    try {
      const updated = await syncDefaultStoriesToDb();
      setStories(updated);
      showToast("Restored 5 default Offer Highlights");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to restore highlights.";
      showToast(msg);
    }
  }, [showToast]);

  const changeOrderStatus = useCallback(
    async (orderId: string, status: OrderStatus) => {
      try {
        const updated = await updateOrderStatus(orderId, status, orders);
        setOrders(updated);
        showToast(`Order marked ${status}`);
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Failed to update order status.";
        showToast(msg);
      }
    },
    [orders, showToast]
  );

  const changeOrderPaymentStatus = useCallback(
    async (orderId: string, paymentStatus: PaymentStatus) => {
      try {
        const updated = await updateOrderPaymentStatus(
          orderId,
          paymentStatus,
          orders
        );
        setOrders(updated);
        showToast(
          paymentStatus === "PAID"
            ? "Payment confirmed (PAID)"
            : "Payment marked PENDING"
        );
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Failed to update payment status.";
        showToast(msg);
      }
    },
    [orders, showToast]
  );

  const syncDefaultCatalog = useCallback(async () => {
    try {
      const res = await syncSeedCatalogToDb();
      await loadSessionAndCatalog(user);
      showToast(
        `Synced ${res.categoriesCount} categories & ${res.productsCount} products to DB`
      );
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Catalog DB sync failed.";
      showToast(msg);
    }
  }, [loadSessionAndCatalog, showToast, user]);

  return (
    <StoreContext.Provider
      value={{
        user,
        profile,
        isAdmin,
        authLoading,
        categories,
        products,
        stories,
        orders,
        cart,
        searchQuery,
        selectedCategorySlug,
        sortBy,
        flashOnly,
        inStockOnly,
        maxPriceInr,
        filterSheetMode,
        appliedCoupon,
        isCartOpen,
        isFilterOpen,
        isMenuOpen,
        toastMessage,
        subtotalInr,
        discountInr,
        shippingInr,
        totalInr,
        totalItems,
        freeShippingRemaining,
        setSearchQuery,
        setSelectedCategorySlug,
        setSortBy,
        setFlashOnly,
        setInStockOnly,
        setMaxPriceInr,
        setFilterSheetMode,
        openFilterSheet,
        resetAllFilters,
        setIsCartOpen,
        setIsFilterOpen,
        setIsMenuOpen,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        applyCoupon,
        removeCoupon,
        placeOrder,
        upsertProduct,
        removeProduct,
        upsertCategory,
        removeCategory,
        upsertStory,
        removeStory,
        restoreDefaultStories,
        changeOrderStatus,
        changeOrderPaymentStatus,
        syncDefaultCatalog,
        refreshProfile,
        signOut,
        refreshData,
        showToast,
      }}
    >
      {children}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-16 left-1/2 z-50 flex max-w-[90vw] -translate-x-1/2 items-center gap-2 rounded-full border border-zinc-800 bg-[#111318] px-4 py-2 text-xs font-semibold text-white shadow-xl"
        >
          <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-[#7DD3FC]" />
          <span className="truncate">{toastMessage}</span>
        </div>
      )}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used inside StoreProvider");
  }
  return ctx;
}
