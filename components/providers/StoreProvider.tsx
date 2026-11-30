"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  createOrder,
  deleteCategoryById,
  deleteProductById,
  fetchCategories,
  fetchOrders,
  fetchProducts,
  saveCategory,
  saveProduct,
  updateOrderStatus,
} from "@/lib/data-service";
import { SEED_PRODUCTS } from "@/lib/seed-products";
import { DEFAULT_CATEGORIES, storeConfig } from "@/lib/store-config";
import {
  CartItem,
  CategoryItem,
  Order,
  OrderStatus,
  Product,
  SortOption,
} from "@/lib/types";

const CART_STORAGE_KEY = "error_auto_cart_v1";
const COUPON_STORAGE_KEY = "error_auto_coupon_v1";

interface StoreContextValue {
  categories: CategoryItem[];
  products: Product[];
  orders: Order[];
  cart: CartItem[];
  searchQuery: string;
  selectedCategorySlug: string;
  sortBy: SortOption;
  flashOnly: boolean;
  appliedCoupon: string;
  isCartOpen: boolean;
  isFilterOpen: boolean;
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
  setIsCartOpen: (open: boolean) => void;
  setIsFilterOpen: (open: boolean) => void;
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
  changeOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  refreshData: () => Promise<void>;
  showToast: (msg: string) => void;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [categories, setCategories] = useState<CategoryItem[]>(DEFAULT_CATEGORIES);
  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [orders, setOrders] = useState<Order[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategorySlug, setSelectedCategorySlug] = useState("all");
  const [sortBy, setSortBy] = useState<SortOption>("featured");
  const [flashOnly, setFlashOnly] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState("");
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 2800);
    return () => clearTimeout(t);
  }, [toastMessage]);

  const refreshData = useCallback(async () => {
    const [loadedCategories, loadedProducts, loadedOrders] = await Promise.all([
      fetchCategories(),
      fetchProducts(),
      fetchOrders(),
    ]);
    setCategories(loadedCategories);
    setProducts(loadedProducts);
    setOrders(loadedOrders);
  }, []);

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
    void refreshData();
  }, [refreshData]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage errors
    }
  }, [cart, hydrated]);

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

  const placeOrder = useCallback(async (order: Order) => {
    const saved = await createOrder(order);
    setOrders((prev) => [saved, ...prev]);
    return saved;
  }, []);

  const upsertProduct = useCallback(
    async (product: Product) => {
      const updated = await saveProduct(product);
      setProducts(updated);
      showToast(`Saved product: ${product.name}`);
    },
    [showToast]
  );

  const removeProduct = useCallback(
    async (productId: string) => {
      const updated = await deleteProductById(productId);
      setProducts(updated);
      showToast("Product deleted");
    },
    [showToast]
  );

  const upsertCategory = useCallback(
    async (category: CategoryItem) => {
      const updated = await saveCategory(category);
      setCategories(updated);
      showToast(`Saved category: ${category.name}`);
    },
    [showToast]
  );

  const removeCategory = useCallback(
    async (categoryId: string) => {
      const updated = await deleteCategoryById(categoryId);
      setCategories(updated);
      showToast("Category removed");
    },
    [showToast]
  );

  const changeOrderStatus = useCallback(
    async (orderId: string, status: OrderStatus) => {
      const updated = await updateOrderStatus(orderId, status);
      setOrders(updated);
      showToast(`Order marked ${status}`);
    },
    [showToast]
  );

  return (
    <StoreContext.Provider
      value={{
        categories,
        products,
        orders,
        cart,
        searchQuery,
        selectedCategorySlug,
        sortBy,
        flashOnly,
        appliedCoupon,
        isCartOpen,
        isFilterOpen,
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
        setIsCartOpen,
        setIsFilterOpen,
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
        changeOrderStatus,
        refreshData,
        showToast,
      }}
    >
      {children}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-20 left-1/2 z-50 -translate-x-1/2 rounded-full border border-[#222834] bg-[#13171F]/95 px-4 py-2 text-xs font-semibold text-white shadow-2xl backdrop-blur-md"
        >
          <span className="mr-2 inline-block h-2 w-2 rounded-full bg-[#EF4444]" />
          {toastMessage}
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
