"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  Database,
  Edit3,
  Eye,
  EyeOff,
  ImagePlus,
  Layers,
  Lock,
  LogOut,
  MessageCircle,
  Package,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Tag,
  Trash2,
  Truck,
  X,
  Zap,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { ResponsiveSheet } from "@/components/ui/ResponsiveSheet";
import { normalizeCouponCode, uploadProductImage } from "@/lib/data-service";
import {
  buildCourierTrackingUrl,
  buildWhatsAppUrl,
  COURIER_SERVICES,
  formatCouponBenefit,
  formatInr,
  slugifyText,
  storeConfig,
} from "@/lib/store-config";
import { getSupabaseClient } from "@/lib/supabase-client";
import {
  CategoryItem,
  Coupon,
  CouponDiscountType,
  Order,
  OrderStatus,
  Product,
  StoryHighlight,
} from "@/lib/types";

const ORDER_STATUSES: OrderStatus[] = [
  "Confirmed",
  "Packed",
  "Dispatched",
  "Delivered",
];

type AdminTab = "products" | "orders" | "stories" | "categories" | "coupons";

export default function AdminDashboardPage() {
  const {
    user,
    isAdmin,
    authLoading,
    categories,
    products,
    stories,
    coupons,
    orders,
    upsertProduct,
    removeProduct,
    upsertCategory,
    removeCategory,
    upsertStory,
    removeStory,
    restoreDefaultStories,
    upsertCoupon,
    deleteCoupon,
    restoreDefaultCoupons,
    changeOrderStatus,
    changeOrderPaymentStatus,
    updateOrderTrackingDetails,
    syncDefaultCatalog,
    signOut,
    showToast,
  } = useStore();

  // Auth Gate State
  const [adminEmail, setAdminEmail] = useState<string>(storeConfig.adminEmail);
  const [adminPassword, setAdminPassword] = useState("");
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [authError, setAuthError] = useState("");
  const [authNotice, setAuthNotice] = useState("");
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Navigation & Filters
  const [activeTab, setActiveTab] = useState<AdminTab>("products");
  const [productSearch, setProductSearch] = useState("");
  const [productCatFilter, setProductCatFilter] = useState("all");
  const [orderSearch, setOrderSearch] = useState("");
  const [orderFilter, setOrderFilter] = useState<
    "all" | "pending" | "paid" | "dispatched"
  >("all");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmDeleteStoryId, setConfirmDeleteStoryId] = useState<
    string | null
  >(null);
  const [confirmDeleteCatId, setConfirmDeleteCatId] = useState<string | null>(
    null
  );
  const [confirmDeleteCouponId, setConfirmDeleteCouponId] = useState<
    string | null
  >(null);
  const [syncingCatalog, setSyncingCatalog] = useState(false);
  const [restoringStories, setRestoringStories] = useState(false);
  const [restoringCoupons, setRestoringCoupons] = useState(false);

  // Product Drawer State
  const [productEditorOpen, setProductEditorOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [pName, setPName] = useState("");
  const [pSku, setPSku] = useState("");
  const [pCategorySlug, setPCategorySlug] = useState(
    categories[0]?.slug || "body-kits-exterior"
  );
  const [pMrp, setPMrp] = useState("3999");
  const [pSalePrice, setPSalePrice] = useState("2499");
  const [pDescription, setPDescription] = useState("");
  const [pStockCount, setPStockCount] = useState("25");
  const [pInStock, setPInStock] = useState(true);
  const [pIsFlashDeal, setPIsFlashDeal] = useState(false);
  const [pBadge, setPBadge] = useState("");
  const [pVariantsText, setPVariantsText] = useState("");
  const [pImages, setPImages] = useState<string[]>([]);
  const [pImageUrlInput, setPImageUrlInput] = useState("");
  const [uploadingProductImages, setUploadingProductImages] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const productFileRef = useRef<HTMLInputElement | null>(null);

  // Category Drawer State
  const [catEditorOpen, setCatEditorOpen] = useState(false);
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [cName, setCName] = useState("");
  const [cShortName, setCShortName] = useState("");
  const [cDescription, setCDescription] = useState("");
  const [cImage, setCImage] = useState("");
  const [uploadingCatImage, setUploadingCatImage] = useState(false);
  const [savingCat, setSavingCat] = useState(false);
  const catFileRef = useRef<HTMLInputElement | null>(null);

  // Offer Story Highlight Drawer State
  const [storyEditorOpen, setStoryEditorOpen] = useState(false);
  const [editingStoryId, setEditingStoryId] = useState<string | null>(null);
  const [sTitle, setSTitle] = useState("");
  const [sBadge, setSBadge] = useState("FLASH OFFER");
  const [sOfferText, setSOfferText] = useState("");
  const [sImage, setSImage] = useState("");
  const [sCtaLabel, setSCtaLabel] = useState("Shop Now");
  const [sCtaHref, setSCtaHref] = useState("/products");
  const [sActive, setSActive] = useState(true);
  const [uploadingStoryImage, setUploadingStoryImage] = useState(false);
  const [savingStory, setSavingStory] = useState(false);
  const storyFileRef = useRef<HTMLInputElement | null>(null);

  // Coupon Drawer State
  const [couponEditorOpen, setCouponEditorOpen] = useState(false);
  const [editingCouponId, setEditingCouponId] = useState<string | null>(null);
  const [cpCode, setCpCode] = useState("");
  const [cpDescription, setCpDescription] = useState("");
  const [cpDiscountType, setCpDiscountType] =
    useState<CouponDiscountType>("percent");
  const [cpDiscountValue, setCpDiscountValue] = useState("15");
  const [cpMinOrderInr, setCpMinOrderInr] = useState("0");
  const [cpMaxDiscountInr, setCpMaxDiscountInr] = useState("");
  const [cpFirstOrderOnly, setCpFirstOrderOnly] = useState(false);
  const [cpActive, setCpActive] = useState(true);
  const [savingCoupon, setSavingCoupon] = useState(false);
  const [couponFormError, setCouponFormError] = useState("");

  // Order Courier & Tracking Drawer State
  const [trackingOrder, setTrackingOrder] = useState<Order | null>(null);
  const [trCourier, setTrCourier] = useState<string>("Delhivery");
  const [trCustomCourier, setTrCustomCourier] = useState("");
  const [trNumber, setTrNumber] = useState("");
  const [trUrl, setTrUrl] = useState("");
  const [trStatus, setTrStatus] = useState<OrderStatus>("Dispatched");
  const [savingTracking, setSavingTracking] = useState(false);
  const [trackingError, setTrackingError] = useState("");

  // Filtered Lists
  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (productCatFilter !== "all" && p.categorySlug !== productCatFilter) {
        return false;
      }
      if (q) {
        return (
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, productSearch, productCatFilter]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderFilter === "pending" && o.paymentStatus === "PAID") return false;
      if (
        orderFilter === "paid" &&
        (o.paymentStatus !== "PAID" || o.status === "Dispatched" || o.status === "Delivered")
      ) {
        return false;
      }
      if (
        orderFilter === "dispatched" &&
        o.status !== "Dispatched" &&
        o.status !== "Delivered"
      ) {
        return false;
      }
      if (q) {
        return (
          o.orderNumber.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.phone.includes(q)
        );
      }
      return true;
    });
  }, [orders, orderSearch, orderFilter]);

  const pendingPaymentCount = useMemo(
    () => orders.filter((o) => o.paymentStatus !== "PAID").length,
    [orders]
  );

  // Auth Handler
  const handleAdminAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthNotice("");

    const supabase = getSupabaseClient();
    if (!supabase) {
      setAuthError("Supabase Auth is not configured.");
      return;
    }

    const cleanEmail = adminEmail.trim().toLowerCase();
    setAuthSubmitting(true);

    if (authMode === "signin") {
      const { error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password: adminPassword,
      });
      setAuthSubmitting(false);
      if (error) {
        setAuthError(error.message);
        return;
      }
      showToast("Admin session authenticated");
    } else {
      if (adminPassword.length < 6) {
        setAuthSubmitting(false);
        setAuthError("Password must be at least 6 characters.");
        return;
      }
      const redirectTo =
        typeof window !== "undefined"
          ? `${window.location.origin}/auth/callback?next=/admin`
          : undefined;
      const { error } = await supabase.auth.signUp({
        email: cleanEmail,
        password: adminPassword,
        options: {
          emailRedirectTo: redirectTo,
          data: { full_name: "Error Automotive Admin" },
        },
      });
      setAuthSubmitting(false);
      if (error) {
        setAuthError(error.message);
        return;
      }
      setAuthNotice(
        `Verification link sent to ${cleanEmail}. Confirm your email, then sign in.`
      );
      setAuthMode("signin");
    }
  };

  // Product Actions
  const openNewProduct = () => {
    const defaultCat = categories[0];
    setEditingProductId(null);
    setPName("");
    setPSku(`ERR-${Math.floor(1000 + Math.random() * 9000)}`);
    setPCategorySlug(defaultCat?.slug || "general");
    setPMrp("4999");
    setPSalePrice("3299");
    setPDescription(
      "Aftermarket street styling & performance upgrade ready for dispatch within 24 hours after UPI payment confirmation."
    );
    setPStockCount("20");
    setPInStock(true);
    setPIsFlashDeal(false);
    setPBadge("");
    setPVariantsText("Gloss Black, Carbon Look");
    setPImages([]);
    setPImageUrlInput("");
    setProductEditorOpen(true);
  };

  const openEditProduct = (p: Product) => {
    setEditingProductId(p.id);
    setPName(p.name);
    setPSku(p.sku);
    setPCategorySlug(p.categorySlug);
    setPMrp(String(p.mrpInr));
    setPSalePrice(String(p.salePriceInr));
    setPDescription(p.description);
    setPStockCount(String(p.stockCount));
    setPInStock(p.inStock);
    setPIsFlashDeal(p.isFlashDeal);
    setPBadge(p.badge || "");
    setPVariantsText(p.variants.map((v) => v.label).join(", "));
    setPImages(p.images || []);
    setPImageUrlInput("");
    setProductEditorOpen(true);
  };

  const handleProductFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadingProductImages(true);
    try {
      const urls = await Promise.all(files.map((f) => uploadProductImage(f)));
      setPImages((prev) => [...prev, ...urls]);
      showToast(`Uploaded ${urls.length} photo(s)`);
    } catch {
      showToast("Could not upload one or more images");
    } finally {
      setUploadingProductImages(false);
      if (productFileRef.current) productFileRef.current.value = "";
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim()) return;
    setSavingProduct(true);
    try {
      const existing = editingProductId
        ? products.find((p) => p.id === editingProductId)
        : null;
      const chosenCat =
        categories.find((c) => c.slug === pCategorySlug) || categories[0];
      const finalImages =
        pImages.length > 0
          ? pImages
          : [chosenCat?.image || "/logo.png"];

      const parsedVariants = pVariantsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .map((label, idx) => {
          const match = existing?.variants.find((v) => v.label === label);
          return (
            match || {
              id: `v-${idx + 1}`,
              label,
              group: "Finish" as const,
              inStock: true,
            }
          );
        });

      const mrpNum = Math.max(0, Number(pMrp) || 0);
      const saleNum = Math.max(0, Number(pSalePrice) || 0);

      const item: Product = {
        id: editingProductId || `prod-${Date.now()}`,
        slug: existing?.slug || slugifyText(pName),
        sku: pSku.trim() || `ERR-${Date.now().toString().slice(-4)}`,
        name: pName.trim(),
        category: chosenCat?.name || "General",
        categorySlug: chosenCat?.slug || pCategorySlug || "general",
        description:
          pDescription.trim() || "Performance & street styling accessory.",
        mrpInr: Math.max(mrpNum, saleNum),
        salePriceInr: saleNum,
        images: finalImages,
        variants:
          parsedVariants.length > 0
            ? parsedVariants
            : [{ id: "v-1", label: "Standard", group: "Spec", inStock: true }],
        isFlashDeal: pIsFlashDeal,
        flashDealEndsAt: pIsFlashDeal
          ? existing?.flashDealEndsAt ||
            new Date(Date.now() + 24 * 3600 * 1000).toISOString()
          : undefined,
        rating: existing?.rating || 4.8,
        reviewCount: existing?.reviewCount || 12,
        inStock: pInStock,
        stockCount: Math.max(0, Number(pStockCount) || 0),
        badge: pBadge.trim() || undefined,
        specs: existing?.specs || [
          { label: "Dispatch", value: "Within 24 Hours (Prepaid UPI)" },
          { label: "Packaging", value: "Foam-Lined Transit Box" },
        ],
        createdAt: existing?.createdAt || new Date().toISOString(),
      };

      await upsertProduct(item);
      setProductEditorOpen(false);
    } finally {
      setSavingProduct(false);
    }
  };

  // Category Actions
  const openNewCategory = () => {
    setEditingCatId(null);
    setCName("");
    setCShortName("");
    setCDescription("");
    setCImage("");
    setCatEditorOpen(true);
  };

  const openEditCategory = (cat: CategoryItem) => {
    setEditingCatId(cat.id);
    setCName(cat.name);
    setCShortName(cat.shortName);
    setCDescription(cat.description);
    setCImage(cat.image);
    setCatEditorOpen(true);
  };

  const handleCatFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCatImage(true);
    try {
      const url = await uploadProductImage(file);
      setCImage(url);
    } finally {
      setUploadingCatImage(false);
      if (catFileRef.current) catFileRef.current.value = "";
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cName.trim()) return;
    setSavingCat(true);
    try {
      const existing = editingCatId
        ? categories.find((c) => c.id === editingCatId)
        : null;
      const item: CategoryItem = {
        id: editingCatId || `cat-${Date.now()}`,
        slug: existing?.slug || slugifyText(cName),
        name: cName.trim(),
        shortName: (cShortName.trim() || cName.trim()).slice(0, 22),
        description: cDescription.trim() || `${cName.trim()} accessories`,
        image: cImage.trim() || "/logo.png",
      };
      await upsertCategory(item);
      setCatEditorOpen(false);
    } finally {
      setSavingCat(false);
    }
  };

  // Story Highlight Actions
  const openNewStory = () => {
    setEditingStoryId(null);
    setSTitle("");
    setSBadge("FLASH OFFER");
    setSOfferText("");
    setSImage(products[0]?.images[0] || "");
    setSCtaLabel("Shop Now");
    setSCtaHref(products[0] ? `/products/${products[0].slug}` : "/products");
    setSActive(true);
    setStoryEditorOpen(true);
  };

  const openEditStory = (st: StoryHighlight) => {
    setEditingStoryId(st.id);
    setSTitle(st.title);
    setSBadge(st.badge);
    setSOfferText(st.offerText);
    setSImage(st.image);
    setSCtaLabel(st.ctaLabel || "Shop Now");
    setSCtaHref(st.ctaHref || "/products");
    setSActive(st.active);
    setStoryEditorOpen(true);
  };

  const handleStoryFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingStoryImage(true);
    try {
      const url = await uploadProductImage(file);
      setSImage(url);
    } finally {
      setUploadingStoryImage(false);
      if (storyFileRef.current) storyFileRef.current.value = "";
    }
  };

  const handleSaveStory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sTitle.trim()) return;
    setSavingStory(true);
    try {
      const existing = editingStoryId
        ? stories.find((s) => s.id === editingStoryId)
        : null;
      const item: StoryHighlight = {
        id: editingStoryId || `story-${Date.now()}`,
        title: sTitle.trim(),
        badge: sBadge.trim() || "OFFER",
        offerText: sOfferText.trim(),
        image: sImage.trim() || "/logo.png",
        ctaLabel: sCtaLabel.trim() || "Shop Now",
        ctaHref: sCtaHref.trim() || "/products",
        active: sActive,
        sortOrder: existing?.sortOrder ?? stories.length + 1,
      };
      await upsertStory(item);
      setStoryEditorOpen(false);
    } finally {
      setSavingStory(false);
    }
  };

  // Coupon Actions
  const openNewCoupon = (firstUserPreset = false) => {
    setEditingCouponId(null);
    setCouponFormError("");
    if (firstUserPreset) {
      setCpCode("WELCOME15");
      setCpDescription(
        "First-Time Buyer Exclusive — 15% OFF on your first Error Automotive order above ₹999"
      );
      setCpDiscountType("percent");
      setCpDiscountValue("15");
      setCpMinOrderInr("999");
      setCpMaxDiscountInr("1500");
      setCpFirstOrderOnly(true);
    } else {
      setCpCode("");
      setCpDescription("");
      setCpDiscountType("percent");
      setCpDiscountValue("10");
      setCpMinOrderInr("0");
      setCpMaxDiscountInr("");
      setCpFirstOrderOnly(false);
    }
    setCpActive(true);
    setCouponEditorOpen(true);
  };

  const openEditCoupon = (coupon: Coupon) => {
    setEditingCouponId(coupon.id);
    setCouponFormError("");
    setCpCode(coupon.code);
    setCpDescription(coupon.description);
    setCpDiscountType(coupon.discountType);
    setCpDiscountValue(String(coupon.discountValue));
    setCpMinOrderInr(String(coupon.minOrderInr || 0));
    setCpMaxDiscountInr(
      coupon.maxDiscountInr && coupon.maxDiscountInr > 0
        ? String(coupon.maxDiscountInr)
        : ""
    );
    setCpFirstOrderOnly(Boolean(coupon.firstOrderOnly));
    setCpActive(coupon.active);
    setCouponEditorOpen(true);
  };

  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponFormError("");
    const code = normalizeCouponCode(cpCode);
    if (!code || code.length < 3) {
      setCouponFormError("Coupon code must be at least 3 letters/numbers.");
      return;
    }
    const valNum = Math.round(Number(cpDiscountValue) || 0);
    if (valNum <= 0) {
      setCouponFormError("Discount value must be greater than 0.");
      return;
    }
    if (cpDiscountType === "percent" && valNum > 90) {
      setCouponFormError("Percentage discount cannot exceed 90%.");
      return;
    }

    setSavingCoupon(true);
    try {
      const maxCapNum = Math.round(Number(cpMaxDiscountInr) || 0);
      const item: Coupon = {
        id: editingCouponId || `cpn-${Date.now()}`,
        code,
        description:
          cpDescription.trim() ||
          `${cpDiscountType === "flat" ? formatInr(valNum) : `${valNum}%`} OFF${cpFirstOrderOnly ? " for First-Time Buyers" : " Storewide"}`,
        discountType: cpDiscountType,
        discountValue: valNum,
        minOrderInr: Math.max(0, Math.round(Number(cpMinOrderInr) || 0)),
        maxDiscountInr:
          cpDiscountType === "percent" && maxCapNum > 0 ? maxCapNum : null,
        firstOrderOnly: cpFirstOrderOnly,
        active: cpActive,
      };
      await upsertCoupon(item);
      setCouponEditorOpen(false);
    } catch (err) {
      setCouponFormError(
        err instanceof Error ? err.message : "Could not save coupon."
      );
    } finally {
      setSavingCoupon(false);
    }
  };

  // Order Courier & Tracking Handlers
  const openOrderTracking = (order: Order) => {
    setTrackingOrder(order);
    setTrackingError("");
    const existingCourier = order.courierName || "Delhivery";
    const isPreset = (COURIER_SERVICES as readonly string[]).includes(
      existingCourier
    );
    setTrCourier(isPreset ? existingCourier : "Other");
    setTrCustomCourier(isPreset ? "" : existingCourier);
    setTrNumber(order.trackingNumber || "");
    setTrUrl(order.trackingUrl || "");
    setTrStatus(order.status === "Confirmed" ? "Dispatched" : order.status);
  };

  const handleSaveTracking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackingOrder) return;
    setTrackingError("");

    const resolvedCourier =
      trCourier === "Other" ? trCustomCourier.trim() : trCourier;
    const cleanNumber = trNumber.trim();
    const autoOrCustomUrl =
      trUrl.trim() ||
      buildCourierTrackingUrl(resolvedCourier, cleanNumber) ||
      "";

    setSavingTracking(true);
    try {
      await updateOrderTrackingDetails(trackingOrder.id, {
        courierName: resolvedCourier,
        trackingNumber: cleanNumber,
        trackingUrl: autoOrCustomUrl,
        status: trStatus,
      });
      setTrackingOrder(null);
    } catch (err) {
      setTrackingError(
        err instanceof Error ? err.message : "Could not save tracking info."
      );
    } finally {
      setSavingTracking(false);
    }
  };

  // Live discount calc for Product drawer
  const liveDiscountPct = Math.max(
    0,
    Math.round(
      (((Number(pMrp) || 0) - (Number(pSalePrice) || 0)) /
        Math.max(1, Number(pMrp) || 1)) *
        100
    )
  );

  // Loading / Auth Gates
  if (authLoading) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center text-sm text-zinc-500">
        Checking Admin Session...
      </div>
    );
  }

  if (user && !isAdmin) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="rounded-2xl border border-red-200 bg-white p-6 text-center shadow-xs">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="font-display text-xl font-extrabold text-[#111318]">
            Admin Access Restricted
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-zinc-600">
            Signed in as <strong>{user.email}</strong>. Store management is
            locked to{" "}
            <code className="font-bold text-[#0F294A]">
              {storeConfig.adminEmail}
            </code>
            .
          </p>
          <div className="mt-5 flex flex-col gap-2">
            <button
              type="button"
              onClick={signOut}
              className="min-h-[44px] w-full rounded-xl bg-[#0F294A] text-xs font-bold text-white hover:bg-[#091B33]"
            >
              Sign Out &amp; Switch Account
            </button>
            <Link
              href="/"
              className="flex min-h-[44px] w-full items-center justify-center rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] text-xs font-semibold text-[#111318]"
            >
              Back to Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="mx-auto max-w-md px-4 py-14">
        <div className="rounded-2xl border border-[#ECEDEF] bg-white p-6 text-center shadow-xs">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-[#0F294A]/15 bg-[#F4F5F7] text-[#0F294A]">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="font-display text-xl font-extrabold text-[#111318]">
            Error Automotive Admin
          </h1>
          <p className="mt-1 text-xs text-zinc-500">
            Verified Supabase Auth &bull; Manage Products, Highlights &amp; Orders
          </p>

          <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-xl bg-[#F4F5F7] p-1">
            <button
              type="button"
              onClick={() => {
                setAuthMode("signin");
                setAuthError("");
              }}
              className={`min-h-[36px] rounded-lg text-xs font-bold ${
                authMode === "signin"
                  ? "bg-white text-[#111318] shadow-xs"
                  : "text-zinc-600"
              }`}
            >
              Admin Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode("signup");
                setAuthError("");
              }}
              className={`min-h-[36px] rounded-lg text-xs font-bold ${
                authMode === "signup"
                  ? "bg-white text-[#111318] shadow-xs"
                  : "text-zinc-600"
              }`}
            >
              First-Time Setup
            </button>
          </div>

          {authNotice && (
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-left text-xs font-medium text-emerald-900">
              {authNotice}
            </div>
          )}

          <form onSubmit={handleAdminAuth} className="mt-4 space-y-3 text-left">
            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-700">
                Admin Email
              </label>
              <input
                type="email"
                required
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder={storeConfig.adminEmail}
                className="min-h-[44px] w-full rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3.5 text-base text-[#111318] focus:border-[#0F294A] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-700">
                Password
              </label>
              <input
                type="password"
                required
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder={
                  authMode === "signup"
                    ? "Create admin password (min 6 chars)"
                    : "Enter verified password"
                }
                className="min-h-[44px] w-full rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3.5 text-base text-[#111318] focus:border-[#0F294A] focus:bg-white focus:outline-none"
              />
            </div>

            {authError && (
              <p className="text-xs font-bold text-[#DC2626]">{authError}</p>
            )}

            <button
              type="submit"
              disabled={authSubmitting}
              className="min-h-[46px] w-full rounded-xl bg-[#0F294A] text-xs font-extrabold text-white hover:bg-[#091B33] disabled:opacity-50"
            >
              {authSubmitting
                ? "Please wait..."
                : authMode === "signin"
                ? "Sign In to Admin Console"
                : "Create & Verify Admin Account"}
            </button>
          </form>

          <p className="mt-4 text-[11px] text-zinc-500">
            Authorized owner email:{" "}
            <code className="font-bold text-[#0F294A]">
              {storeConfig.adminEmail}
            </code>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-3 pt-4 pb-16 sm:px-6 sm:pt-6">
      {/* Clean Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#ECEDEF] bg-white p-4">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F4F5F7] text-[#111318] hover:bg-zinc-200"
            aria-label="Back to Store"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="flex items-center gap-2 font-display text-lg font-extrabold text-[#111318] sm:text-xl">
              <ShieldCheck className="h-5 w-5 text-[#0F294A]" />
              Store Console
            </h1>
            <p className="text-xs text-zinc-500">
              {user.email} &bull; Live PostgreSQL Sync
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={syncingCatalog}
            onClick={async () => {
              setSyncingCatalog(true);
              await syncDefaultCatalog();
              setSyncingCatalog(false);
            }}
            className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3 text-xs font-semibold text-zinc-700 hover:bg-zinc-200 disabled:opacity-50"
          >
            <Database className="h-3.5 w-3.5 text-[#0F294A]" />
            <span>{syncingCatalog ? "Syncing..." : "Sync Defaults"}</span>
          </button>

          <button
            type="button"
            onClick={signOut}
            className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#ECEDEF] bg-white px-3 text-xs font-semibold text-zinc-600 hover:text-[#111318]"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Quick Summary Strip */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5 sm:gap-3.5">
        <button
          type="button"
          onClick={() => setActiveTab("products")}
          className="rounded-2xl border border-[#ECEDEF] bg-white p-3.5 text-left transition hover:border-[#0F294A]/30"
        >
          <p className="text-[11px] font-bold text-zinc-500 uppercase">Products</p>
          <p className="tabular-nums mt-1 font-display text-2xl font-extrabold text-[#111318]">
            {products.length}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("orders")}
          className="rounded-2xl border border-[#ECEDEF] bg-white p-3.5 text-left transition hover:border-[#0F294A]/30"
        >
          <p className="text-[11px] font-bold text-zinc-500 uppercase">
            Orders{" "}
            {pendingPaymentCount > 0 && (
              <span className="ml-1 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] text-amber-800">
                {pendingPaymentCount} Unpaid
              </span>
            )}
          </p>
          <p className="tabular-nums mt-1 font-display text-2xl font-extrabold text-[#0F294A]">
            {orders.length}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("stories")}
          className="rounded-2xl border border-[#ECEDEF] bg-white p-3.5 text-left transition hover:border-[#0F294A]/30"
        >
          <p className="text-[11px] font-bold text-zinc-500 uppercase">
            Highlights
          </p>
          <p className="tabular-nums mt-1 font-display text-2xl font-extrabold text-[#111318]">
            {stories.filter((s) => s.active).length}
            <span className="text-sm font-semibold text-zinc-400">
              /{stories.length}
            </span>
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("categories")}
          className="rounded-2xl border border-[#ECEDEF] bg-white p-3.5 text-left transition hover:border-[#0F294A]/30"
        >
          <p className="text-[11px] font-bold text-zinc-500 uppercase">
            Categories
          </p>
          <p className="tabular-nums mt-1 font-display text-2xl font-extrabold text-[#111318]">
            {categories.length}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("coupons")}
          className="col-span-2 rounded-2xl border border-[#ECEDEF] bg-white p-3.5 text-left transition hover:border-[#0F294A]/30 sm:col-span-1"
        >
          <p className="text-[11px] font-bold text-zinc-500 uppercase">
            Coupons
          </p>
          <p className="tabular-nums mt-1 font-display text-2xl font-extrabold text-emerald-700">
            {coupons.filter((c) => c.active).length}
            <span className="text-sm font-semibold text-zinc-400">
              /{coupons.length}
            </span>
          </p>
        </button>
      </div>

      {/* Clean Wrapped Tabs + Quick Add Action */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-1.5">
          {(
            [
              { id: "products", label: "Products", icon: Package, count: products.length },
              { id: "orders", label: "Orders", icon: ShoppingCart, count: orders.length },
              { id: "stories", label: "Highlights", icon: Sparkles, count: stories.length },
              { id: "categories", label: "Categories", icon: Layers, count: categories.length },
              { id: "coupons", label: "Coupons", icon: Tag, count: coupons.length },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold transition sm:rounded-full sm:px-4 ${
                  active
                    ? "bg-[#0F294A] text-white shadow-xs"
                    : "border border-[#ECEDEF] bg-white text-zinc-700 hover:bg-[#F4F5F7]"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">
                  {tab.label} ({tab.count})
                </span>
              </button>
            );
          })}
        </div>

        {/* Contextual Easy Add Button */}
        {activeTab === "products" && (
          <button
            type="button"
            onClick={openNewProduct}
            className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#0F294A] px-4 text-xs font-extrabold text-white shadow-xs hover:bg-[#091B33] sm:w-auto"
          >
            <Plus className="h-4 w-4" />
            <span>Add Product</span>
          </button>
        )}
        {activeTab === "stories" && (
          <button
            type="button"
            onClick={openNewStory}
            className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#0F294A] px-4 text-xs font-extrabold text-white shadow-xs hover:bg-[#091B33] sm:w-auto"
          >
            <Plus className="h-4 w-4" />
            <span>Add Offer Highlight</span>
          </button>
        )}
        {activeTab === "categories" && (
          <button
            type="button"
            onClick={openNewCategory}
            className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#0F294A] px-4 text-xs font-extrabold text-white shadow-xs hover:bg-[#091B33] sm:w-auto"
          >
            <Plus className="h-4 w-4" />
            <span>Add Category</span>
          </button>
        )}
        {activeTab === "coupons" && (
          <button
            type="button"
            onClick={() => openNewCoupon(false)}
            className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#0F294A] px-4 text-xs font-extrabold text-white shadow-xs hover:bg-[#091B33] sm:w-auto"
          >
            <Plus className="h-4 w-4" />
            <span>Add Coupon</span>
          </button>
        )}
      </div>

      {/* ========================================================= */}
      {/* TAB 1: PRODUCTS                                           */}
      {/* ========================================================= */}
      {activeTab === "products" && (
        <div className="space-y-4">
          {/* Quick Filter Toolbar */}
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="search"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Search products by name or SKU..."
                className="min-h-[42px] w-full rounded-xl border border-[#ECEDEF] bg-white pr-4 pl-10 text-base text-[#111318] placeholder:text-zinc-400 focus:border-[#0F294A] focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter products by category"
              value={productCatFilter}
              onChange={(e) => setProductCatFilter(e.target.value)}
              className="min-h-[42px] rounded-xl border border-[#ECEDEF] bg-white px-3.5 text-base font-semibold text-[#111318] focus:border-[#0F294A] focus:outline-none sm:w-56"
            >
              <option value="all">All Categories ({products.length})</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.shortName}
                </option>
              ))}
            </select>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="rounded-2xl border border-[#ECEDEF] bg-white p-10 text-center">
              <p className="text-sm font-bold text-[#111318]">No matching products</p>
              <button
                type="button"
                onClick={openNewProduct}
                className="mt-3 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0F294A] px-4 text-xs font-bold text-white"
              >
                <Plus className="h-4 w-4" /> Add First Product
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {filteredProducts.map((product) => (
                <div
                  key={product.id}
                  className="flex min-w-0 flex-col gap-3 overflow-hidden rounded-2xl border border-[#ECEDEF] bg-white p-3.5"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#F4F5F7] sm:h-20 sm:w-20">
                      <img
                        src={product.images[0] || "/logo.png"}
                        alt={product.name}
                        className="h-full w-full object-cover"
                      />
                      {product.images.length > 1 && (
                        <span className="tabular-nums absolute right-1 bottom-1 rounded-md bg-black/80 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          +{product.images.length - 1}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="line-clamp-2 font-display text-sm leading-snug font-bold text-[#111318]">
                        {product.name}
                      </p>
                      <p className="truncate text-[11px] text-zinc-500">
                        {product.sku} &bull; {product.category}
                      </p>

                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <span className="tabular-nums text-sm font-extrabold text-[#0F294A]">
                          {formatInr(product.salePriceInr)}
                        </span>
                        <span className="tabular-nums text-xs text-zinc-400 line-through">
                          {formatInr(product.mrpInr)}
                        </span>
                        <span
                          className={`ml-auto rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            product.inStock
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          {product.inStock
                            ? `Stock: ${product.stockCount}`
                            : "Out of Stock"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Clean Wrapped Action Bar (Never clips off mobile edge) */}
                  <div className="grid grid-cols-2 gap-2 border-t border-[#ECEDEF] pt-2.5">
                    <button
                      type="button"
                      onClick={() => openEditProduct(product)}
                      className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-[#F4F5F7] px-3 text-xs font-bold text-[#111318] transition hover:bg-zinc-200"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>

                    {confirmDeleteId === product.id ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await removeProduct(product.id);
                          setConfirmDeleteId(null);
                        }}
                        className="flex min-h-[38px] items-center justify-center rounded-xl bg-red-600 px-3 text-xs font-bold text-white hover:bg-red-700"
                      >
                        Confirm Delete
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(product.id)}
                        className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-red-50 px-3 text-xs font-bold text-red-700 transition hover:bg-red-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 2: ORDERS                                             */}
      {/* ========================================================= */}
      {activeTab === "orders" && (
        <div className="space-y-4">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="search"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Search by Order #, customer name, or mobile..."
                className="min-h-[42px] w-full rounded-xl border border-[#ECEDEF] bg-white pr-4 pl-10 text-base text-[#111318] placeholder:text-zinc-400 focus:border-[#0F294A] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "pending", label: "Unpaid (WhatsApp)" },
                  { id: "paid", label: "Paid • To Ship" },
                  { id: "dispatched", label: "Shipped" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setOrderFilter(f.id)}
                  className={`min-h-[38px] shrink-0 rounded-full px-3.5 text-xs font-bold transition ${
                    orderFilter === f.id
                      ? "bg-[#0F294A] text-white"
                      : "border border-[#ECEDEF] bg-white text-zinc-600 hover:bg-[#F4F5F7]"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="rounded-2xl border border-[#ECEDEF] bg-white p-10 text-center text-xs text-zinc-500">
              No matching orders found.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredOrders.map((order) => {
                const trackPart = order.trackingNumber
                  ? ` Your order (${order.courierName || "Courier"}: ${order.trackingNumber}) is currently ${order.status}.`
                  : "";
                const customerWaHref = buildWhatsAppUrl(
                  `Hi ${order.customerName}, regarding your Error Automotive Order ${order.orderNumber} (Total: ${formatInr(order.totalInr)}).${trackPart}`
                );
                const isPaid = order.paymentStatus === "PAID";

                return (
                  <div
                    key={order.id}
                    className="min-w-0 overflow-hidden rounded-2xl border border-[#ECEDEF] bg-white p-4"
                  >
                    <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="tabular-nums font-display text-sm font-extrabold text-[#0F294A]">
                            {order.orderNumber}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              isPaid
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-800"
                            }`}
                          >
                            {order.paymentMethod === "COD"
                              ? "Legacy COD"
                              : order.paymentMethod === "RAZORPAY"
                              ? "Razorpay"
                              : "WhatsApp UPI"}{" "}
                            • {order.paymentStatus}
                          </span>
                        </div>
                        <p className="text-sm font-bold text-[#111318]">
                          {order.customerName} •{" "}
                          <span className="tabular-nums text-zinc-600">
                            {order.phone}
                          </span>
                        </p>
                        <p className="text-xs text-zinc-500">
                          {order.addressLine}, {order.city}, {order.state} -{" "}
                          {order.pincode}
                        </p>
                        <p className="text-xs text-zinc-700">
                          {order.items
                            .map(
                              (i) => `${i.qty}× ${i.name} (${i.variantLabel})`
                            )
                            .join(", ")}
                        </p>
                        {(order.courierName || order.trackingNumber) && (
                          <div className="inline-flex flex-wrap items-center gap-1.5 rounded-lg border border-[#0F294A]/20 bg-[#F4F7FC] px-2.5 py-1 text-[11px] font-bold text-[#0F294A]">
                            <Truck className="h-3.5 w-3.5 shrink-0" />
                            <span>
                              {order.courierName || "Courier"}
                              {order.trackingNumber
                                ? ` • ${order.trackingNumber}`
                                : ""}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex w-full flex-col gap-2 sm:w-auto sm:items-end">
                        <span className="tabular-nums font-display text-lg font-extrabold text-[#111318]">
                          {formatInr(order.totalInr)}
                        </span>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              changeOrderPaymentStatus(
                                order.id,
                                isPaid ? "PENDING" : "PAID"
                              )
                            }
                            className={`flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition ${
                              isPaid
                                ? "bg-emerald-600 text-white hover:bg-emerald-700"
                                : "border border-[#0F294A]/25 bg-[#F4F5F7] text-[#0F294A] hover:bg-zinc-200"
                            }`}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>{isPaid ? "Paid" : "Mark Paid"}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => openOrderTracking(order)}
                            className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#0F294A]/25 bg-[#F4F7FC] px-3 text-xs font-bold text-[#0F294A] hover:bg-zinc-200"
                          >
                            <Truck className="h-3.5 w-3.5" />
                            <span>
                              {order.trackingNumber
                                ? "Edit Tracking"
                                : "Courier / Track"}
                            </span>
                          </button>

                          <a
                            href={customerWaHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex min-h-[38px] items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            <span>WhatsApp</span>
                          </a>
                        </div>

                        {/* 1-Tap Mobile-Friendly Order Status Stepper (replaces native OS dropdown) */}
                        <div className="w-full space-y-1.5 sm:w-auto sm:text-right">
                          <span className="block text-[10px] font-bold tracking-wider text-zinc-400 uppercase">
                            Fulfillment Status
                          </span>
                          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                            {ORDER_STATUSES.map((st) => {
                              const active = order.status === st;
                              return (
                                <button
                                  key={st}
                                  type="button"
                                  onClick={() => changeOrderStatus(order.id, st)}
                                  className={`min-h-[36px] rounded-xl px-2.5 text-[11px] font-bold transition ${
                                    active
                                      ? "bg-[#0F294A] text-white shadow-xs"
                                      : "border border-[#ECEDEF] bg-[#F4F5F7] text-zinc-600 hover:bg-zinc-200"
                                  }`}
                                >
                                  {st}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 3: OFFER HIGHLIGHTS / STATUS                          */}
      {/* ========================================================= */}
      {activeTab === "stories" && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#ECEDEF] bg-[#F4F5F7] px-4 py-3 text-xs text-zinc-600">
            <span className="min-w-0 flex-1">
              Status Highlights appear as the round rings at the top of Home. Add, edit, hide, or delete any highlight below.
            </span>
            {stories.length === 0 && (
              <button
                type="button"
                disabled={restoringStories}
                onClick={async () => {
                  setRestoringStories(true);
                  await restoreDefaultStories();
                  setRestoringStories(false);
                }}
                className="min-h-[36px] shrink-0 rounded-xl bg-white px-3 text-xs font-bold text-[#0F294A] shadow-xs"
              >
                {restoringStories ? "Restoring..." : "Restore 5 Defaults"}
              </button>
            )}
          </div>

          {stories.length === 0 ? (
            <div className="rounded-2xl border border-[#ECEDEF] bg-white p-10 text-center">
              <p className="text-sm font-bold text-[#111318]">
                No Offer Highlights yet
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Add a new highlight or restore starter drops to show rings on Home.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={openNewStory}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0F294A] px-4 text-xs font-bold text-white"
                >
                  <Plus className="h-4 w-4" /> Add Offer Highlight
                </button>
                <button
                  type="button"
                  disabled={restoringStories}
                  onClick={async () => {
                    setRestoringStories(true);
                    await restoreDefaultStories();
                    setRestoringStories(false);
                  }}
                  className="inline-flex min-h-[40px] items-center rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-4 text-xs font-bold text-[#111318]"
                >
                  Restore 5 Defaults
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {stories.map((st) => (
                <div
                  key={st.id}
                  className="flex min-w-0 flex-col gap-3 overflow-hidden rounded-2xl border border-[#ECEDEF] bg-white p-3.5"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full border-2 border-[#0F294A] bg-[#151A22] sm:h-16 sm:w-16">
                      <img
                        src={st.image}
                        alt={st.title}
                        className="h-full w-full object-cover"
                      />
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full bg-[#F4F5F7] px-2 py-0.5 text-[10px] font-bold text-[#0F294A]">
                          {st.badge}
                        </span>
                        <button
                          type="button"
                          onClick={() => upsertStory({ ...st, active: !st.active })}
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            st.active
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-zinc-100 text-zinc-500"
                          }`}
                        >
                          {st.active ? (
                            <Eye className="h-3 w-3" />
                          ) : (
                            <EyeOff className="h-3 w-3" />
                          )}
                          {st.active ? "Live" : "Hidden"}
                        </button>
                      </div>
                      <p className="line-clamp-2 font-display text-sm font-bold text-[#111318]">
                        {st.title}
                      </p>
                      <p className="line-clamp-2 text-xs text-zinc-500">
                        {st.offerText || st.ctaHref}
                      </p>
                      <p className="break-all text-[11px] font-semibold text-[#0F294A]">
                        {st.ctaLabel} → {st.ctaHref}
                      </p>
                    </div>
                  </div>

                  {/* Clean Wrapped Action Bar (Never clips off mobile edge) */}
                  <div className="grid grid-cols-2 gap-2 border-t border-[#ECEDEF] pt-2.5">
                    <button
                      type="button"
                      onClick={() => openEditStory(st)}
                      className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-[#F4F5F7] px-3 text-xs font-bold text-[#111318] transition hover:bg-zinc-200"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>

                    {confirmDeleteStoryId === st.id ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await removeStory(st.id);
                          setConfirmDeleteStoryId(null);
                        }}
                        className="flex min-h-[38px] items-center justify-center rounded-xl bg-red-600 px-3 text-xs font-bold text-white hover:bg-red-700"
                      >
                        Confirm Delete
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteStoryId(st.id)}
                        className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-red-50 px-3 text-xs font-bold text-red-700 transition hover:bg-red-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 4: CATEGORIES                                         */}
      {/* ========================================================= */}
      {activeTab === "categories" &&
        (categories.length === 0 ? (
          <div className="rounded-2xl border border-[#ECEDEF] bg-white p-10 text-center">
            <p className="text-sm font-bold text-[#111318]">
              No Categories added yet
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Create your own store categories or use Sync Defaults to load starter categories.
            </p>
            <button
              type="button"
              onClick={openNewCategory}
              className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0F294A] px-4 text-xs font-bold text-white"
            >
              <Plus className="h-4 w-4" /> Add First Category
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {categories.map((cat) => {
              const count = products.filter(
                (p) => p.categorySlug === cat.slug
              ).length;
              return (
                <div
                  key={cat.id}
                  className="flex min-w-0 flex-col gap-3 overflow-hidden rounded-2xl border border-[#ECEDEF] bg-white p-3.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <img
                      src={cat.image}
                      alt={cat.name}
                      className="h-14 w-14 shrink-0 rounded-xl bg-[#F4F5F7] object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-1 font-display text-sm font-bold text-[#111318]">
                        {cat.name}
                      </p>
                      <p className="line-clamp-1 text-xs text-zinc-500">
                        {cat.description}
                      </p>
                      <p className="truncate text-[11px] font-semibold text-[#0F294A]">
                        {count} products &bull; /{cat.slug}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 border-t border-[#ECEDEF] pt-2.5">
                    <button
                      type="button"
                      onClick={() => openEditCategory(cat)}
                      className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-[#F4F5F7] px-3 text-xs font-bold text-[#111318] transition hover:bg-zinc-200"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>

                    {confirmDeleteCatId === cat.id ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await removeCategory(cat.id);
                          setConfirmDeleteCatId(null);
                        }}
                        className="flex min-h-[38px] items-center justify-center rounded-xl bg-red-600 px-3 text-xs font-bold text-white hover:bg-red-700"
                      >
                        Confirm Delete
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteCatId(cat.id)}
                        className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-red-50 px-3 text-xs font-bold text-red-700 transition hover:bg-red-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ))}

      {/* ========================================================= */}
      {/* TAB 5: COUPON CODES & FIRST-ORDER OFFERS                  */}
      {/* ========================================================= */}
      {activeTab === "coupons" && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#ECEDEF] bg-[#F4F5F7] px-4 py-3 text-xs text-zinc-600">
            <span className="min-w-0 flex-1">
              Create percentage or flat ₹ promo codes, set minimum bag spend, or restrict a code exclusively to{" "}
              <strong className="text-[#0F294A]">First-Time Buyers</strong> (verified by account, email &amp; phone).
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => openNewCoupon(true)}
                className="min-h-[36px] shrink-0 rounded-xl bg-amber-100 px-3 text-xs font-bold text-amber-900 hover:bg-amber-200"
              >
                + 1st-Order Promo
              </button>
              {coupons.length === 0 && (
                <button
                  type="button"
                  disabled={restoringCoupons}
                  onClick={async () => {
                    setRestoringCoupons(true);
                    await restoreDefaultCoupons();
                    setRestoringCoupons(false);
                  }}
                  className="min-h-[36px] shrink-0 rounded-xl bg-white px-3 text-xs font-bold text-[#0F294A] shadow-xs"
                >
                  {restoringCoupons ? "Restoring..." : "Restore Starter Coupons"}
                </button>
              )}
            </div>
          </div>

          {coupons.length === 0 ? (
            <div className="rounded-2xl border border-[#ECEDEF] bg-white p-10 text-center">
              <p className="text-sm font-bold text-[#111318]">
                No Coupon Codes created yet
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Add a first-order discount or storewide promo code for checkout.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => openNewCoupon(true)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0F294A] px-4 text-xs font-bold text-white"
                >
                  <Plus className="h-4 w-4" /> Create First-User Coupon
                </button>
                <button
                  type="button"
                  disabled={restoringCoupons}
                  onClick={async () => {
                    setRestoringCoupons(true);
                    await restoreDefaultCoupons();
                    setRestoringCoupons(false);
                  }}
                  className="inline-flex min-h-[40px] items-center rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-4 text-xs font-bold text-[#111318]"
                >
                  Restore Starter Coupons
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {coupons.map((cpn) => (
                <div
                  key={cpn.id}
                  className="flex min-w-0 flex-col gap-3 overflow-hidden rounded-2xl border border-[#ECEDEF] bg-white p-3.5"
                >
                  <div className="flex min-w-0 items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-lg border border-dashed border-[#0F294A]/40 bg-[#F4F7FC] px-2.5 py-0.5 font-mono text-sm font-extrabold tracking-wider text-[#0F294A]">
                          {cpn.code}
                        </span>
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                          {formatCouponBenefit(cpn)}
                        </span>
                        {cpn.firstOrderOnly && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-900">
                            <Sparkles className="h-2.5 w-2.5" />
                            1st Order Only
                          </span>
                        )}
                      </div>

                      <p className="line-clamp-2 text-xs text-zinc-600">
                        {cpn.description || "Store promo discount"}
                      </p>

                      <p className="text-[11px] font-semibold text-zinc-500">
                        Min Bag:{" "}
                        <strong className="text-[#111318]">
                          {cpn.minOrderInr > 0
                            ? formatInr(cpn.minOrderInr)
                            : "No Minimum"}
                        </strong>
                        {cpn.maxDiscountInr && cpn.maxDiscountInr > 0 && (
                          <>
                            {" "}
                            &bull; Cap:{" "}
                            <strong className="text-[#111318]">
                              {formatInr(cpn.maxDiscountInr)}
                            </strong>
                          </>
                        )}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        upsertCoupon({ ...cpn, active: !cpn.active })
                      }
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                        cpn.active
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-zinc-100 text-zinc-500"
                      }`}
                    >
                      {cpn.active ? (
                        <Eye className="h-3 w-3" />
                      ) : (
                        <EyeOff className="h-3 w-3" />
                      )}
                      {cpn.active ? "Live" : "Paused"}
                    </button>
                  </div>

                  {/* Clean Wrapped Action Bar (Never clips off mobile edge) */}
                  <div className="grid grid-cols-2 gap-2 border-t border-[#ECEDEF] pt-2.5">
                    <button
                      type="button"
                      onClick={() => openEditCoupon(cpn)}
                      className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-[#F4F5F7] px-3 text-xs font-bold text-[#111318] transition hover:bg-zinc-200"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>

                    {confirmDeleteCouponId === cpn.id ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteCoupon(cpn.id);
                          setConfirmDeleteCouponId(null);
                        }}
                        className="flex min-h-[38px] items-center justify-center rounded-xl bg-red-600 px-3 text-xs font-bold text-white hover:bg-red-700"
                      >
                        Confirm Delete
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteCouponId(cpn.id)}
                        className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-red-50 px-3 text-xs font-bold text-red-700 transition hover:bg-red-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* DRAWER: ADD / EDIT PRODUCT                                */}
      {/* ========================================================= */}
      <ResponsiveSheet
        open={productEditorOpen}
        onClose={() => setProductEditorOpen(false)}
        title={editingProductId ? "Edit Product" : "Add New Product"}
        subtitle="Upload photos, set price, stock & category"
        desktopMode="drawer"
      >
        <form onSubmit={handleSaveProduct} className="space-y-4">
          {/* Step 1: Photos */}
          <div className="space-y-2.5 rounded-2xl border border-[#ECEDEF] bg-[#F4F5F7] p-3.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-extrabold text-[#111318]">
                1. Product Photos ({pImages.length})
              </p>
              <button
                type="button"
                disabled={uploadingProductImages}
                onClick={() => productFileRef.current?.click()}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-white px-3 text-xs font-bold text-[#111318] shadow-xs hover:bg-zinc-100 disabled:opacity-50"
              >
                <ImagePlus className="h-4 w-4 text-[#0F294A]" />
                <span>
                  {uploadingProductImages ? "Uploading..." : "Upload Photo(s)"}
                </span>
              </button>
              <input
                ref={productFileRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleProductFiles}
                className="hidden"
              />
            </div>

            {pImages.length > 0 ? (
              <div className="grid grid-cols-3 gap-2">
                {pImages.map((imgUrl, idx) => (
                  <div
                    key={`${imgUrl.slice(0, 28)}-${idx}`}
                    className="group relative aspect-square overflow-hidden rounded-xl bg-[#111419]"
                  >
                    <img
                      src={imgUrl}
                      alt={`Product photo ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                    {idx === 0 ? (
                      <span className="absolute top-1 left-1 rounded bg-[#0F294A] px-1.5 py-0.5 text-[9px] font-bold text-white">
                        COVER
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          setPImages((prev) => [
                            prev[idx],
                            ...prev.filter((_, i) => i !== idx),
                          ])
                        }
                        className="absolute bottom-1 left-1 flex h-6 items-center gap-0.5 rounded bg-black/80 px-1.5 text-[10px] font-bold text-amber-300"
                      >
                        <ArrowUp className="h-3 w-3" /> Cover
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setPImages((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label={`Remove photo ${idx + 1}`}
                      className="absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/80 text-white hover:bg-red-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-2 text-center text-[11px] text-zinc-500">
                Tap &ldquo;Upload Photo(s)&rdquo; or paste an image link below.
              </p>
            )}

            <div className="flex gap-2">
              <input
                type="url"
                value={pImageUrlInput}
                onChange={(e) => setPImageUrlInput(e.target.value)}
                placeholder="Or paste image URL..."
                className="min-h-[40px] flex-1 rounded-xl border border-[#ECEDEF] bg-white px-3 text-base text-[#111318] focus:border-[#0F294A] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  if (!pImageUrlInput.trim()) return;
                  setPImages((prev) => [...prev, pImageUrlInput.trim()]);
                  setPImageUrlInput("");
                }}
                className="min-h-[40px] rounded-xl bg-white px-3 text-xs font-bold text-[#111318] shadow-xs"
              >
                Add
              </button>
            </div>
          </div>

          {/* Step 2: Details */}
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-700">
                Product Name *
              </label>
              <input
                type="text"
                required
                value={pName}
                onChange={(e) => setPName(e.target.value)}
                placeholder="e.g. Gloss Black Side Skirt Extensions"
                className="min-h-[42px] w-full rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3 text-base text-[#111318] focus:border-[#0F294A] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-xs font-bold text-zinc-700">
                  Category
                </label>
                <select
                  value={pCategorySlug}
                  onChange={(e) => setPCategorySlug(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3 text-base text-[#111318] focus:border-[#0F294A] focus:bg-white focus:outline-none"
                >
                  {categories.length === 0 && (
                    <option value="general">General</option>
                  )}
                  {categories.map((c) => (
                    <option key={c.id} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-zinc-700">
                  SKU
                </label>
                <input
                  type="text"
                  value={pSku}
                  onChange={(e) => setPSku(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3 text-base text-[#111318] focus:border-[#0F294A] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {/* Pricing with Live Discount Pill */}
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-xs font-bold text-zinc-700">
                  Selling Price (₹) *
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  required
                  value={pSalePrice}
                  onChange={(e) => setPSalePrice(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3 text-base font-bold text-[#0F294A] focus:border-[#0F294A] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-bold text-zinc-700">
                    Original MRP (₹)
                  </label>
                  {liveDiscountPct > 0 && (
                    <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                      -{liveDiscountPct}%
                    </span>
                  )}
                </div>
                <input
                  type="number"
                  inputMode="numeric"
                  required
                  value={pMrp}
                  onChange={(e) => setPMrp(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3 text-base text-[#111318] focus:border-[#0F294A] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-xs font-bold text-zinc-700">
                  Stock Qty
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  value={pStockCount}
                  onChange={(e) => setPStockCount(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3 text-base text-[#111318] focus:border-[#0F294A] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-zinc-700">
                  Availability
                </label>
                <button
                  type="button"
                  onClick={() => setPInStock(!pInStock)}
                  className={`min-h-[42px] w-full rounded-xl text-xs font-bold ${
                    pInStock
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-red-50 text-red-700"
                  }`}
                >
                  {pInStock ? "In Stock" : "Out of Stock"}
                </button>
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-bold text-zinc-700">
                  Variants (comma separated)
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setPVariantsText("Gloss Black, Matte Black, Forged Carbon")
                  }
                  className="text-[11px] font-bold text-[#0F294A] hover:underline"
                >
                  + Finish Preset
                </button>
              </div>
              <input
                type="text"
                value={pVariantsText}
                onChange={(e) => setPVariantsText(e.target.value)}
                placeholder="Gloss Black, Carbon Fiber"
                className="min-h-[42px] w-full rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3 text-base text-[#111318] focus:border-[#0F294A] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-700">
                Description
              </label>
              <textarea
                rows={3}
                value={pDescription}
                onChange={(e) => setPDescription(e.target.value)}
                className="w-full rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] p-3 text-base text-[#111318] focus:border-[#0F294A] focus:bg-white focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => setPIsFlashDeal(!pIsFlashDeal)}
              className={`flex min-h-[44px] w-full items-center justify-between rounded-xl border px-3.5 text-xs font-bold ${
                pIsFlashDeal
                  ? "border-[#0F294A] bg-[#0F294A] text-white"
                  : "border-[#ECEDEF] bg-[#F4F5F7] text-[#111318]"
              }`}
            >
              <span className="flex items-center gap-2">
                <Zap className="h-4 w-4" /> Feature in Trending Drops
              </span>
              <span>{pIsFlashDeal ? "YES" : "NO"}</span>
            </button>
          </div>

          <button
            type="submit"
            disabled={uploadingProductImages || savingProduct}
            className="min-h-[48px] w-full rounded-xl bg-[#0F294A] text-sm font-extrabold text-white hover:bg-[#091B33] disabled:opacity-50"
          >
            {savingProduct
              ? "Saving..."
              : editingProductId
              ? "Save Product Changes"
              : "Publish Product"}
          </button>
        </form>
      </ResponsiveSheet>

      {/* ========================================================= */}
      {/* DRAWER: ADD / EDIT CATEGORY                               */}
      {/* ========================================================= */}
      <ResponsiveSheet
        open={catEditorOpen}
        onClose={() => setCatEditorOpen(false)}
        title={editingCatId ? "Edit Category" : "New Category"}
        subtitle="Set category name, thumbnail & description"
        desktopMode="drawer"
      >
        <form onSubmit={handleSaveCategory} className="space-y-4">
          <div className="space-y-2 rounded-2xl border border-[#ECEDEF] bg-[#F4F5F7] p-3.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-extrabold text-[#111318]">
                Category Photo
              </p>
              <button
                type="button"
                disabled={uploadingCatImage}
                onClick={() => catFileRef.current?.click()}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-white px-3 text-xs font-bold text-[#111318] shadow-xs"
              >
                <ImagePlus className="h-4 w-4 text-[#0F294A]" />
                <span>{uploadingCatImage ? "Uploading..." : "Upload Photo"}</span>
              </button>
              <input
                ref={catFileRef}
                type="file"
                accept="image/*"
                onChange={handleCatFile}
                className="hidden"
              />
            </div>

            {cImage && (
              <div className="aspect-[16/9] w-full overflow-hidden rounded-xl bg-[#111419]">
                <img
                  src={cImage}
                  alt="Category preview"
                  className="h-full w-full object-cover"
                />
              </div>
            )}

            <input
              type="text"
              value={cImage}
              onChange={(e) => setCImage(e.target.value)}
              placeholder="Or paste image URL..."
              className="min-h-[40px] w-full rounded-xl border border-[#ECEDEF] bg-white px-3 text-base text-[#111318] focus:border-[#0F294A] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-zinc-700">
              Category Name *
            </label>
            <input
              type="text"
              required
              value={cName}
              onChange={(e) => setCName(e.target.value)}
              placeholder="e.g. Exhausts & Mufflers"
              className="min-h-[42px] w-full rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3 text-base text-[#111318] focus:border-[#0F294A] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-zinc-700">
              Short Label (for filter pills)
            </label>
            <input
              type="text"
              maxLength={22}
              value={cShortName}
              onChange={(e) => setCShortName(e.target.value)}
              placeholder="e.g. Exhausts"
              className="min-h-[42px] w-full rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3 text-base text-[#111318] focus:border-[#0F294A] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-zinc-700">
              Short Description
            </label>
            <input
              type="text"
              value={cDescription}
              onChange={(e) => setCDescription(e.target.value)}
              placeholder="e.g. Dual tips & valvetronic mufflers"
              className="min-h-[42px] w-full rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3 text-base text-[#111318] focus:border-[#0F294A] focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={uploadingCatImage || savingCat}
            className="min-h-[48px] w-full rounded-xl bg-[#0F294A] text-sm font-extrabold text-white hover:bg-[#091B33] disabled:opacity-50"
          >
            {savingCat
              ? "Saving..."
              : editingCatId
              ? "Save Category"
              : "Publish Category"}
          </button>
        </form>
      </ResponsiveSheet>

      {/* ========================================================= */}
      {/* DRAWER: ADD / EDIT OFFER HIGHLIGHT                        */}
      {/* ========================================================= */}
      <ResponsiveSheet
        open={storyEditorOpen}
        onClose={() => setStoryEditorOpen(false)}
        title={editingStoryId ? "Edit Offer Highlight" : "New Offer Highlight"}
        subtitle="Displays in top round status circles with Shop Now button"
        desktopMode="drawer"
      >
        <form onSubmit={handleSaveStory} className="space-y-4">
          <div className="space-y-2 rounded-2xl border border-[#ECEDEF] bg-[#F4F5F7] p-3.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-extrabold text-[#111318]">
                Highlight Image
              </p>
              <button
                type="button"
                disabled={uploadingStoryImage}
                onClick={() => storyFileRef.current?.click()}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-white px-3 text-xs font-bold text-[#111318] shadow-xs"
              >
                <ImagePlus className="h-4 w-4 text-[#0F294A]" />
                <span>
                  {uploadingStoryImage ? "Uploading..." : "Upload Photo"}
                </span>
              </button>
              <input
                ref={storyFileRef}
                type="file"
                accept="image/*"
                onChange={handleStoryFile}
                className="hidden"
              />
            </div>

            {sImage && (
              <div className="aspect-[16/10] w-full overflow-hidden rounded-xl bg-[#111419]">
                <img
                  src={sImage}
                  alt="Highlight preview"
                  className="h-full w-full object-cover"
                />
              </div>
            )}

            <input
              type="text"
              value={sImage}
              onChange={(e) => setSImage(e.target.value)}
              placeholder="Or paste image URL..."
              className="min-h-[40px] w-full rounded-xl border border-[#ECEDEF] bg-white px-3 text-base text-[#111318] focus:border-[#0F294A] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-700">
                Circle Label *
              </label>
              <input
                type="text"
                required
                maxLength={22}
                value={sTitle}
                onChange={(e) => setSTitle(e.target.value)}
                placeholder="e.g. 40% Off LEDs"
                className="min-h-[42px] w-full rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3 text-base text-[#111318] focus:border-[#0F294A] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-700">
                Offer Badge
              </label>
              <input
                type="text"
                value={sBadge}
                onChange={(e) => setSBadge(e.target.value)}
                placeholder="FLASH OFFER"
                className="min-h-[42px] w-full rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3 text-base text-[#111318] focus:border-[#0F294A] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-zinc-700">
              Offer / Promo Text
            </label>
            <textarea
              rows={3}
              value={sOfferText}
              onChange={(e) => setSOfferText(e.target.value)}
              placeholder="Mention discount, product highlight or coupon code..."
              className="w-full rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] p-3 text-base text-[#111318] focus:border-[#0F294A] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-700">
                Button Text
              </label>
              <input
                type="text"
                value={sCtaLabel}
                onChange={(e) => setSCtaLabel(e.target.value)}
                placeholder="Shop Now"
                className="min-h-[42px] w-full rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3 text-base text-[#111318] focus:border-[#0F294A] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-700">
                Quick Link Picker
              </label>
              <select
                value=""
                onChange={(e) => {
                  if (e.target.value) setSCtaHref(e.target.value);
                }}
                className="min-h-[42px] w-full rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-2.5 text-base text-[#111318] focus:border-[#0F294A] focus:outline-none"
              >
                <option value="">Choose Product / Category...</option>
                <optgroup label="Categories">
                  {categories.map((c) => (
                    <option key={c.id} value={`/products?category=${c.slug}`}>
                      Category: {c.shortName}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Products">
                  {products.map((p) => (
                    <option key={p.id} value={`/products/${p.slug}`}>
                      {p.name.slice(0, 32)} ({formatInr(p.salePriceInr)})
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-zinc-700">
              Shop Now Destination URL *
            </label>
            <input
              type="text"
              required
              value={sCtaHref}
              onChange={(e) => setSCtaHref(e.target.value)}
              placeholder="/products/..."
              className="min-h-[42px] w-full rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3 text-base text-[#111318] focus:border-[#0F294A] focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => setSActive(!sActive)}
            className={`flex min-h-[44px] w-full items-center justify-between rounded-xl border px-3.5 text-xs font-bold ${
              sActive
                ? "border-[#0F294A] bg-[#0F294A] text-white"
                : "border-[#ECEDEF] bg-[#F4F5F7] text-[#111318]"
            }`}
          >
            <span>Visible on Storefront Status Strip</span>
            <span>{sActive ? "LIVE" : "HIDDEN"}</span>
          </button>

          <button
            type="submit"
            disabled={uploadingStoryImage || savingStory}
            className="min-h-[48px] w-full rounded-xl bg-[#0F294A] text-sm font-extrabold text-white hover:bg-[#091B33] disabled:opacity-50"
          >
            {savingStory
              ? "Saving..."
              : editingStoryId
              ? "Save Highlight"
              : "Publish Highlight"}
          </button>
        </form>
      </ResponsiveSheet>

      {/* ========================================================= */}
      {/* DRAWER: ADD / EDIT COUPON CODE                            */}
      {/* ========================================================= */}
      <ResponsiveSheet
        open={couponEditorOpen}
        onClose={() => setCouponEditorOpen(false)}
        title={editingCouponId ? `Edit Coupon (${cpCode})` : "New Promo Coupon"}
        subtitle="Configure percent or flat ₹ off, minimum spend & first-order rules"
        desktopMode="drawer"
      >
        <form onSubmit={handleSaveCoupon} className="space-y-4">
          {couponFormError && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700">
              {couponFormError}
            </p>
          )}

          <div>
            <label className="mb-1 block text-xs font-bold text-zinc-700">
              Coupon Code *
            </label>
            <input
              type="text"
              required
              maxLength={24}
              value={cpCode}
              onChange={(e) => setCpCode(normalizeCouponCode(e.target.value))}
              placeholder="e.g. FIRST15 or FLAT250"
              className="min-h-[44px] w-full rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3 font-mono text-base font-extrabold tracking-wider uppercase text-[#0F294A] focus:border-[#0F294A] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-700">
                Discount Type
              </label>
              <select
                value={cpDiscountType}
                onChange={(e) =>
                  setCpDiscountType(e.target.value as CouponDiscountType)
                }
                className="min-h-[42px] w-full rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3 text-base font-semibold text-[#111318] focus:border-[#0F294A] focus:outline-none"
              >
                <option value="percent">Percentage (% OFF)</option>
                <option value="flat">Flat Amount (₹ OFF)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-700">
                {cpDiscountType === "flat"
                  ? "Flat Discount (₹) *"
                  : "Percent Off (%) *"}
              </label>
              <input
                type="number"
                inputMode="numeric"
                required
                min={1}
                max={cpDiscountType === "percent" ? 90 : undefined}
                value={cpDiscountValue}
                onChange={(e) => setCpDiscountValue(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3 text-base font-bold text-[#0F294A] focus:border-[#0F294A] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-700">
                Min Bag Spend (₹)
              </label>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                value={cpMinOrderInr}
                onChange={(e) => setCpMinOrderInr(e.target.value)}
                placeholder="0 for no min"
                className="min-h-[42px] w-full rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3 text-base text-[#111318] focus:border-[#0F294A] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-700">
                Max Discount Cap (₹)
              </label>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                disabled={cpDiscountType === "flat"}
                value={cpDiscountType === "flat" ? "" : cpMaxDiscountInr}
                onChange={(e) => setCpMaxDiscountInr(e.target.value)}
                placeholder={cpDiscountType === "flat" ? "N/A for flat" : "Optional cap"}
                className="min-h-[42px] w-full rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3 text-base text-[#111318] focus:border-[#0F294A] focus:bg-white focus:outline-none disabled:opacity-50"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-zinc-700">
              Customer-Facing Description
            </label>
            <textarea
              rows={2}
              value={cpDescription}
              onChange={(e) => setCpDescription(e.target.value)}
              placeholder="e.g. First-Time Buyer Exclusive — 15% OFF your first order above ₹999"
              className="w-full rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] p-3 text-base text-[#111318] focus:border-[#0F294A] focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => setCpFirstOrderOnly(!cpFirstOrderOnly)}
            className={`flex min-h-[48px] w-full items-center justify-between rounded-xl border px-3.5 text-left text-xs font-bold ${
              cpFirstOrderOnly
                ? "border-amber-400 bg-amber-50 text-amber-900"
                : "border-[#ECEDEF] bg-[#F4F5F7] text-[#111318]"
            }`}
          >
            <div>
              <p className="flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                <span>First-Time User / 1st Order Only</span>
              </p>
              <p className="text-[11px] font-medium opacity-75">
                Automatically checks past orders by account, Gmail &amp; phone
              </p>
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                cpFirstOrderOnly
                  ? "bg-amber-600 text-white"
                  : "bg-zinc-200 text-zinc-600"
              }`}
            >
              {cpFirstOrderOnly ? "1ST ORDER ONLY" : "ALL USERS"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCpActive(!cpActive)}
            className={`flex min-h-[44px] w-full items-center justify-between rounded-xl border px-3.5 text-xs font-bold ${
              cpActive
                ? "border-[#0F294A] bg-[#0F294A] text-white"
                : "border-[#ECEDEF] bg-[#F4F5F7] text-[#111318]"
            }`}
          >
            <span>Coupon Status on Storefront</span>
            <span>{cpActive ? "LIVE" : "PAUSED"}</span>
          </button>

          <button
            type="submit"
            disabled={savingCoupon}
            className="min-h-[48px] w-full rounded-xl bg-[#0F294A] text-sm font-extrabold text-white hover:bg-[#091B33] disabled:opacity-50"
          >
            {savingCoupon
              ? "Saving Coupon..."
              : editingCouponId
              ? "Save Coupon Changes"
              : "Publish Coupon Code"}
          </button>
        </form>
      </ResponsiveSheet>

      {/* ========================================================= */}
      {/* DRAWER: UPDATE ORDER COURIER & TRACKING                   */}
      {/* ========================================================= */}
      <ResponsiveSheet
        open={Boolean(trackingOrder)}
        onClose={() => setTrackingOrder(null)}
        title={`Shipment Tracking • ${trackingOrder?.orderNumber || ""}`}
        subtitle="Customer sees courier partner, AWB number & live track link inside My Orders"
        desktopMode="drawer"
      >
        <form onSubmit={handleSaveTracking} className="space-y-4">
          {trackingError && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700">
              {trackingError}
            </p>
          )}

          <div>
            <label className="mb-1 block text-xs font-bold text-zinc-700">
              Courier Partner
            </label>
            <select
              value={trCourier}
              onChange={(e) => setTrCourier(e.target.value)}
              className="min-h-[42px] w-full rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3 text-base font-semibold text-[#111318] focus:border-[#0F294A] focus:outline-none"
            >
              {COURIER_SERVICES.map((svc) => (
                <option key={svc} value={svc}>
                  {svc}
                </option>
              ))}
            </select>
          </div>

          {trCourier === "Other" && (
            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-700">
                Custom Courier Name *
              </label>
              <input
                type="text"
                required
                value={trCustomCourier}
                onChange={(e) => setTrCustomCourier(e.target.value)}
                placeholder="e.g. Professional Couriers / Shree Maruti"
                className="min-h-[42px] w-full rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3 text-base text-[#111318] focus:border-[#0F294A] focus:bg-white focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-bold text-zinc-700">
              Tracking Number / AWB *
            </label>
            <input
              type="text"
              required
              value={trNumber}
              onChange={(e) => setTrNumber(e.target.value.trim())}
              placeholder="e.g. DLV9948271625"
              className="min-h-[44px] w-full rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3 font-mono text-base font-bold text-[#0F294A] focus:border-[#0F294A] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-zinc-700">
              Tracking URL (optional — auto-generated for major couriers)
            </label>
            <input
              type="url"
              value={trUrl}
              onChange={(e) => setTrUrl(e.target.value)}
              placeholder="Leave blank to auto-link courier tracking page"
              className="min-h-[42px] w-full rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3 text-base text-[#111318] focus:border-[#0F294A] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-zinc-700">
              Update Order Status
            </label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {ORDER_STATUSES.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setTrStatus(st)}
                  className={`min-h-[38px] rounded-xl px-2.5 text-xs font-bold transition ${
                    trStatus === st
                      ? "bg-[#0F294A] text-white"
                      : "border border-[#ECEDEF] bg-[#F4F5F7] text-zinc-700"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={savingTracking}
            className="min-h-[48px] w-full rounded-xl bg-[#0F294A] text-sm font-extrabold text-white hover:bg-[#091B33] disabled:opacity-50"
          >
            {savingTracking
              ? "Saving Tracking..."
              : "Save Courier & Tracking Info"}
          </button>
        </form>
      </ResponsiveSheet>
    </div>
  );
}
