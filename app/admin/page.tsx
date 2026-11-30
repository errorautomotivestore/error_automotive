"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUp,
  Edit3,
  FolderPlus,
  ImagePlus,
  Layers,
  Lock,
  Package,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { ResponsiveSheet } from "@/components/ui/ResponsiveSheet";
import { uploadProductImage } from "@/lib/data-service";
import { formatInr, slugifyText, storeConfig } from "@/lib/store-config";
import { CategoryItem, OrderStatus, Product } from "@/lib/types";

const ADMIN_SESSION_KEY = "error_auto_admin_unlocked_v1";
const ORDER_STATUSES: OrderStatus[] = [
  "Confirmed",
  "Packed",
  "Dispatched",
  "Delivered",
];

export default function AdminDashboardPage() {
  const {
    categories,
    products,
    orders,
    upsertProduct,
    removeProduct,
    upsertCategory,
    removeCategory,
    changeOrderStatus,
    showToast,
  } = useStore();

  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");
  const [activeTab, setActiveTab] = useState<"orders" | "products" | "categories">(
    "products"
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Product Editor Sheet State
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [categorySlug, setCategorySlug] = useState(
    categories[0]?.slug || "body-kits-exterior"
  );
  const [mrpInr, setMrpInr] = useState("3999");
  const [salePriceInr, setSalePriceInr] = useState("2499");
  const [description, setDescription] = useState("");
  const [stockCount, setStockCount] = useState("25");
  const [isFlashDeal, setIsFlashDeal] = useState(false);
  const [variantsText, setVariantsText] = useState("");
  const [productImages, setProductImages] = useState<string[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [uploadingImages, setUploadingImages] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Category Form State
  const [newCatName, setNewCatName] = useState("");
  const [newCatDesc, setNewCatDesc] = useState("");

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(ADMIN_SESSION_KEY) === "1") {
        setUnlocked(true);
      }
    } catch {
      // Ignore
    }
  }, []);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === storeConfig.adminPin) {
      setUnlocked(true);
      setPinError("");
      try {
        window.sessionStorage.setItem(ADMIN_SESSION_KEY, "1");
      } catch {
        // Ignore
      }
    } else {
      setPinError(`Incorrect PIN. Default demo PIN: ${storeConfig.adminPin}`);
    }
  };

  const openNewProduct = () => {
    const defaultCat = categories[0];
    setEditingId(null);
    setName("");
    setSku(`ERR-NEW-${Math.floor(100 + Math.random() * 900)}`);
    setCategorySlug(defaultCat?.slug || "body-kits-exterior");
    setMrpInr("4999");
    setSalePriceInr("3299");
    setDescription(
      "Aftermarket street styling and performance accessory ready for 24-hour dispatch."
    );
    setStockCount("20");
    setIsFlashDeal(false);
    setVariantsText("Gloss Black, Carbon Look");
    setProductImages([]);
    setImageUrlInput("");
    setEditorOpen(true);
  };

  const openEditProduct = (p: Product) => {
    setEditingId(p.id);
    setName(p.name);
    setSku(p.sku);
    setCategorySlug(p.categorySlug);
    setMrpInr(String(p.mrpInr));
    setSalePriceInr(String(p.salePriceInr));
    setDescription(p.description);
    setStockCount(String(p.stockCount));
    setIsFlashDeal(p.isFlashDeal);
    setVariantsText(p.variants.map((v) => v.label).join(", "));
    setProductImages(p.images || []);
    setImageUrlInput("");
    setEditorOpen(true);
  };

  const handleFilesSelected = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setUploadingImages(true);
    try {
      const uploadedUrls = await Promise.all(
        files.map((file) => uploadProductImage(file))
      );
      setProductImages((prev) => [...prev, ...uploadedUrls]);
      showToast(`Added ${uploadedUrls.length} image(s)`);
    } catch {
      showToast("Could not process one or more images");
    } finally {
      setUploadingImages(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleAddImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    setProductImages((prev) => [...prev, trimmed]);
    setImageUrlInput("");
  };

  const handleSetCoverImage = (idx: number) => {
    setProductImages((prev) => {
      if (idx <= 0 || idx >= prev.length) return prev;
      const picked = prev[idx];
      return [picked, ...prev.filter((_, i) => i !== idx)];
    });
  };

  const handleRemoveImage = (idx: number) => {
    setProductImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const existing = editingId ? products.find((p) => p.id === editingId) : null;
    const chosenCat =
      categories.find((c) => c.slug === categorySlug) || categories[0];

    const finalImages =
      productImages.length > 0
        ? productImages
        : [chosenCat?.image || "/products/splitter.jpg"];

    const parsedVariants = variantsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((label, idx) => {
        const prevMatch = existing?.variants.find((v) => v.label === label);
        return (
          prevMatch || {
            id: `v-${idx + 1}`,
            label,
            group: "Finish" as const,
            inStock: true,
          }
        );
      });

    const payload: Product = {
      id: existing?.id || `prod-${Date.now()}`,
      slug:
        existing?.slug ||
        `${slugifyText(name)}-${Date.now().toString().slice(-4)}`,
      sku: sku.trim() || `ERR-${Date.now().toString().slice(-4)}`,
      name: name.trim(),
      category: chosenCat?.name || "Body Kits & Exterior",
      categorySlug: chosenCat?.slug || "body-kits-exterior",
      description: description.trim(),
      mrpInr: Math.max(0, Number(mrpInr) || 0),
      salePriceInr: Math.max(0, Number(salePriceInr) || 0),
      images: finalImages,
      variants:
        parsedVariants.length > 0
          ? parsedVariants
          : [{ id: "v-1", label: "Standard Spec", group: "Finish", inStock: true }],
      isFlashDeal,
      flashDealEndsAt: isFlashDeal
        ? new Date(Date.now() + 18 * 3600 * 1000).toISOString()
        : undefined,
      rating: existing?.rating || 4.8,
      reviewCount: existing?.reviewCount || 12,
      inStock: Number(stockCount) > 0,
      stockCount: Math.max(0, Number(stockCount) || 0),
      badge: isFlashDeal ? "Flash" : existing?.badge,
      specs: existing?.specs?.length
        ? existing.specs
        : [{ label: "Dispatch", value: "24H Pan-India" }],
    };

    await upsertProduct(payload);
    setEditorOpen(false);
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    const cleanName = newCatName.trim();
    const newItem: CategoryItem = {
      id: `cat-${Date.now()}`,
      slug: slugifyText(cleanName),
      name: cleanName,
      shortName: cleanName.slice(0, 22),
      description: newCatDesc.trim() || `${cleanName} modifications`,
      image: "/products/splitter.jpg",
    };
    await upsertCategory(newItem);
    setNewCatName("");
    setNewCatDesc("");
  };

  if (!unlocked) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="rounded-2xl border border-[#222834] bg-[#13171F] p-6 text-center shadow-2xl">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl border border-[#EF4444]/40 bg-[#090B0E] text-[#EF4444]">
            <Lock className="h-7 w-7" />
          </div>
          <h1 className="font-display text-xl font-extrabold text-white">
            Error Automotive Admin
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Products, Multi-Image Gallery, Categories &amp; Orders
          </p>

          <form onSubmit={handleUnlock} className="mt-5 space-y-3 text-left">
            <label className="block text-xs font-bold text-slate-300">
              Admin Passcode
            </label>
            <input
              type="password"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder={`Enter PIN (demo: ${storeConfig.adminPin})`}
              className="min-h-[46px] w-full rounded-xl border border-[#222834] bg-[#090B0E] px-3.5 text-base text-white placeholder:text-slate-500 focus:border-[#EF4444] focus:outline-none"
            />
            {pinError && (
              <p className="text-xs font-bold text-[#EF4444]">{pinError}</p>
            )}
            <button
              type="submit"
              className="min-h-[48px] w-full rounded-xl bg-[#EF4444] text-sm font-extrabold text-white hover:bg-red-600"
            >
              Unlock Admin Dashboard
            </button>
          </form>

          <p className="mt-4 text-[11px] text-slate-500">
            Demo Passcode: <code className="text-[#F59E0B]">{storeConfig.adminPin}</code>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-3 pt-4 pb-16 sm:px-6 sm:pt-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#222834] bg-[#13171F] text-slate-200 hover:border-slate-500"
            aria-label="Back to Store"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="flex items-center gap-2 font-display text-xl font-extrabold text-white sm:text-2xl">
              <ShieldCheck className="h-5 w-5 text-[#EF4444]" />
              Store Admin Console
            </h1>
            <p className="text-xs text-slate-400">
              Add, edit &amp; delete products with multi-image galleries
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openNewProduct}
          className="flex min-h-[44px] items-center gap-2 rounded-xl bg-[#EF4444] px-4 text-xs font-bold text-white hover:bg-red-600"
        >
          <Plus className="h-4 w-4" />
          <span>Add Product</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-4">
        <div className="rounded-xl border border-[#222834] bg-[#13171F] p-3.5">
          <p className="text-[11px] font-bold text-slate-400 uppercase">Total Orders</p>
          <p className="tabular-nums mt-1 font-display text-2xl font-extrabold text-white">
            {orders.length}
          </p>
        </div>
        <div className="rounded-xl border border-[#222834] bg-[#13171F] p-3.5">
          <p className="text-[11px] font-bold text-slate-400 uppercase">Revenue</p>
          <p className="tabular-nums mt-1 font-display text-2xl font-extrabold text-[#F59E0B]">
            {formatInr(orders.reduce((s, o) => s + o.totalInr, 0))}
          </p>
        </div>
        <div className="rounded-xl border border-[#222834] bg-[#13171F] p-3.5">
          <p className="text-[11px] font-bold text-slate-400 uppercase">Active SKUs</p>
          <p className="tabular-nums mt-1 font-display text-2xl font-extrabold text-white">
            {products.length}
          </p>
        </div>
        <div className="rounded-xl border border-[#222834] bg-[#13171F] p-3.5">
          <p className="text-[11px] font-bold text-slate-400 uppercase">Categories</p>
          <p className="tabular-nums mt-1 font-display text-2xl font-extrabold text-[#EF4444]">
            {categories.length}
          </p>
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="flex flex-wrap gap-2 border-b border-[#222834] pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("products")}
          className={`flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-xs font-bold transition ${
            activeTab === "products"
              ? "bg-[#EF4444] text-white"
              : "border border-[#222834] bg-[#13171F] text-slate-300"
          }`}
        >
          <Package className="h-4 w-4" />
          <span>Products ({products.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("orders")}
          className={`flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-xs font-bold transition ${
            activeTab === "orders"
              ? "bg-[#EF4444] text-white"
              : "border border-[#222834] bg-[#13171F] text-slate-300"
          }`}
        >
          <ShoppingCart className="h-4 w-4" />
          <span>Orders ({orders.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("categories")}
          className={`flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-xs font-bold transition ${
            activeTab === "categories"
              ? "bg-[#EF4444] text-white"
              : "border border-[#222834] bg-[#13171F] text-slate-300"
          }`}
        >
          <Layers className="h-4 w-4" />
          <span>Categories ({categories.length})</span>
        </button>
      </div>

      {/* Orders Tab */}
      {activeTab === "orders" && (
        <div className="space-y-3">
          {orders.map((order) => (
            <div
              key={order.id}
              className="rounded-xl border border-[#222834] bg-[#13171F] p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="tabular-nums font-display text-sm font-extrabold text-[#F59E0B]">
                      {order.orderNumber}
                    </span>
                    <span className="rounded-md border border-[#222834] bg-[#090B0E] px-2 py-0.5 text-[11px] font-bold text-slate-300">
                      {order.paymentMethod} • {order.paymentStatus}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-white">
                    {order.customerName} •{" "}
                    <span className="tabular-nums text-slate-300">
                      {order.phone}
                    </span>
                  </p>
                  <p className="text-xs text-slate-400">
                    {order.addressLine}, {order.city}, {order.state} -{" "}
                    {order.pincode}
                  </p>
                  <p className="text-xs text-slate-300">
                    {order.items
                      .map((i) => `${i.qty}× ${i.name} (${i.variantLabel})`)
                      .join(", ")}
                  </p>
                </div>

                <div className="flex w-full flex-col gap-2 sm:w-auto sm:items-end">
                  <span className="tabular-nums font-display text-lg font-extrabold text-white">
                    {formatInr(order.totalInr)}
                  </span>
                  <select
                    aria-label={`Order status for ${order.orderNumber}`}
                    value={order.status}
                    onChange={(e) =>
                      changeOrderStatus(order.id, e.target.value as OrderStatus)
                    }
                    className="min-h-[44px] w-full rounded-xl border border-[#222834] bg-[#090B0E] px-3 text-base font-bold text-white focus:border-[#EF4444] focus:outline-none sm:w-44"
                  >
                    {ORDER_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Products Tab */}
      {activeTab === "products" && (
        <div className="grid gap-3 md:grid-cols-2">
          {products.map((product) => (
            <div
              key={product.id}
              className="flex gap-3 rounded-xl border border-[#222834] bg-[#13171F] p-3.5"
            >
              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-[#222834] bg-[#090B0E]">
                <img
                  src={product.images[0] || "/logo.png"}
                  alt={product.name}
                  className="h-full w-full object-cover"
                />
                {product.images.length > 1 && (
                  <span className="tabular-nums absolute right-1 bottom-1 rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    +{product.images.length - 1}
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-bold text-white">
                      {product.name}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {product.sku} • {product.category}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditProduct(product)}
                      aria-label={`Edit ${product.name}`}
                      className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#222834] bg-[#090B0E] text-slate-300 hover:border-[#EF4444] hover:text-white"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>

                    {confirmDeleteId === product.id ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await removeProduct(product.id);
                          setConfirmDeleteId(null);
                        }}
                        className="min-h-[40px] rounded-lg bg-[#EF4444] px-2.5 text-[11px] font-bold text-white"
                      >
                        Confirm
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(product.id)}
                        aria-label={`Delete ${product.name}`}
                        className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#222834] bg-[#090B0E] text-slate-400 hover:border-[#EF4444] hover:text-[#EF4444]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="tabular-nums font-extrabold text-white">
                    {formatInr(product.salePriceInr)}
                  </span>
                  <span className="tabular-nums text-slate-500 line-through">
                    {formatInr(product.mrpInr)}
                  </span>
                  <span className="rounded-md border border-[#222834] bg-[#090B0E] px-2 py-0.5 text-[11px] text-slate-300">
                    Stock: {product.stockCount}
                  </span>
                  <span className="rounded-md border border-[#222834] bg-[#090B0E] px-2 py-0.5 text-[11px] text-slate-300">
                    {product.images.length} photo{product.images.length === 1 ? "" : "s"}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    upsertProduct({
                      ...product,
                      isFlashDeal: !product.isFlashDeal,
                      flashDealEndsAt: !product.isFlashDeal
                        ? new Date(Date.now() + 18 * 3600 * 1000).toISOString()
                        : undefined,
                    })
                  }
                  className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 text-[11px] font-bold ${
                    product.isFlashDeal
                      ? "bg-[#F59E0B] text-[#090B0E]"
                      : "border border-[#222834] bg-[#090B0E] text-slate-400"
                  }`}
                >
                  <Zap className="h-3 w-3" />
                  {product.isFlashDeal ? "Flash Deal ON" : "Make Flash Deal"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Categories Tab */}
      {activeTab === "categories" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleAddCategory}
            className="space-y-3 rounded-xl border border-[#222834] bg-[#13171F] p-4 lg:col-span-5"
          >
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-white">
              <FolderPlus className="h-4 w-4 text-[#EF4444]" />
              Add New Category
            </h2>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-300">
                Category Name *
              </label>
              <input
                type="text"
                required
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="e.g. Exhausts & Mufflers"
                className="min-h-[44px] w-full rounded-xl border border-[#222834] bg-[#090B0E] px-3 text-base text-white focus:border-[#EF4444] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-300">
                Short Description
              </label>
              <input
                type="text"
                value={newCatDesc}
                onChange={(e) => setNewCatDesc(e.target.value)}
                placeholder="e.g. Dual tips & valvetronic mufflers"
                className="min-h-[44px] w-full rounded-xl border border-[#222834] bg-[#090B0E] px-3 text-base text-white focus:border-[#EF4444] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="min-h-[46px] w-full rounded-xl bg-[#EF4444] text-xs font-extrabold text-white hover:bg-red-600"
            >
              Add Category
            </button>
          </form>

          <div className="space-y-2.5 lg:col-span-7">
            {categories.map((cat) => {
              const count = products.filter(
                (p) => p.categorySlug === cat.slug
              ).length;
              return (
                <div
                  key={cat.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#222834] bg-[#13171F] p-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <img
                      src={cat.image}
                      alt={cat.name}
                      className="h-12 w-12 shrink-0 rounded-lg border border-[#222834] object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-bold text-white">
                        {cat.name}
                      </p>
                      <p className="truncate text-[11px] text-slate-400">
                        /{cat.slug} • {count} products
                      </p>
                    </div>
                  </div>

                  {categories.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeCategory(cat.id)}
                      aria-label={`Delete ${cat.name}`}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#222834] bg-[#090B0E] text-slate-400 hover:border-[#EF4444] hover:text-[#EF4444]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Product Add/Edit Sheet with Multi-Image Manager */}
      <ResponsiveSheet
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editingId ? "Edit Product" : "Add New Product"}
        subtitle="Upload multiple photos, set pricing & category"
        desktopMode="drawer"
      >
        <form onSubmit={handleSaveProduct} className="space-y-4">
          {/* Multi-Image Gallery Manager */}
          <div className="space-y-2.5 rounded-xl border border-[#222834] bg-[#090B0E] p-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-white">
                Product Photos ({productImages.length})
              </p>
              <button
                type="button"
                disabled={uploadingImages}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#EF4444]/15 px-3 text-xs font-bold text-[#EF4444] hover:bg-[#EF4444]/25 disabled:opacity-50"
              >
                <ImagePlus className="h-4 w-4" />
                <span>{uploadingImages ? "Adding..." : "Upload Photos"}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleFilesSelected}
                className="hidden"
              />
            </div>

            {productImages.length > 0 ? (
              <div className="grid grid-cols-3 gap-2">
                {productImages.map((imgUrl, idx) => (
                  <div
                    key={`${imgUrl.slice(0, 32)}-${idx}`}
                    className="group relative aspect-square overflow-hidden rounded-lg border border-[#222834] bg-[#13171F]"
                  >
                    <img
                      src={imgUrl}
                      alt={`Product photo ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                    {idx === 0 && (
                      <span className="absolute top-1 left-1 rounded bg-[#EF4444] px-1.5 py-0.5 text-[9px] font-bold text-white">
                        COVER
                      </span>
                    )}
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => handleSetCoverImage(idx)}
                        title="Set as Cover"
                        aria-label="Set as Cover"
                        className="absolute bottom-1 left-1 flex h-7 items-center gap-0.5 rounded bg-black/80 px-1.5 text-[10px] font-bold text-[#F59E0B] hover:bg-black"
                      >
                        <ArrowUp className="h-3 w-3" /> Cover
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemoveImage(idx)}
                      aria-label={`Remove photo ${idx + 1}`}
                      className="absolute top-1 right-1 flex h-7 w-7 items-center justify-center rounded-md bg-black/80 text-white hover:bg-[#EF4444]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-2 text-center text-[11px] text-slate-500">
                Upload 1 or more photos from your phone/PC or paste an image URL below.
              </p>
            )}

            {/* Paste Image URL */}
            <div className="flex gap-2 pt-1">
              <input
                type="url"
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                placeholder="Or paste image URL (https://...)"
                className="min-h-[42px] flex-1 rounded-lg border border-[#222834] bg-[#13171F] px-3 text-base text-white placeholder:text-slate-500 focus:border-[#EF4444] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddImageUrl}
                className="min-h-[42px] rounded-lg border border-[#222834] bg-[#13171F] px-3 text-xs font-bold text-slate-200 hover:border-slate-500"
              >
                Add URL
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-300">
              Product Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Gloss Black Side Skirt Extensions"
              className="min-h-[44px] w-full rounded-xl border border-[#222834] bg-[#090B0E] px-3 text-base text-white focus:border-[#EF4444] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-300">
                SKU
              </label>
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#222834] bg-[#090B0E] px-3 text-base text-white focus:border-[#EF4444] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-300">
                Stock Qty
              </label>
              <input
                type="number"
                inputMode="numeric"
                value={stockCount}
                onChange={(e) => setStockCount(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#222834] bg-[#090B0E] px-3 text-base text-white focus:border-[#EF4444] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-300">
              Category
            </label>
            <select
              value={categorySlug}
              onChange={(e) => setCategorySlug(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-[#222834] bg-[#090B0E] px-3 text-base text-white focus:border-[#EF4444] focus:outline-none"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-300">
                MRP (₹)
              </label>
              <input
                type="number"
                inputMode="numeric"
                value={mrpInr}
                onChange={(e) => setMrpInr(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#222834] bg-[#090B0E] px-3 text-base text-white focus:border-[#EF4444] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-300">
                Sale Price (₹)
              </label>
              <input
                type="number"
                inputMode="numeric"
                value={salePriceInr}
                onChange={(e) => setSalePriceInr(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#222834] bg-[#090B0E] px-3 text-base text-white focus:border-[#EF4444] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-300">
              Variants (comma-separated)
            </label>
            <input
              type="text"
              value={variantsText}
              onChange={(e) => setVariantsText(e.target.value)}
              placeholder="e.g. Gloss Black, Carbon Look, Red Lip"
              className="min-h-[44px] w-full rounded-xl border border-[#222834] bg-[#090B0E] px-3 text-base text-white placeholder:text-slate-500 focus:border-[#EF4444] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-300">
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-[#222834] bg-[#090B0E] p-3 text-base text-white focus:border-[#EF4444] focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => setIsFlashDeal(!isFlashDeal)}
            className={`flex min-h-[44px] w-full items-center justify-between rounded-xl border px-3.5 text-xs font-bold ${
              isFlashDeal
                ? "border-[#F59E0B] bg-[#F59E0B]/15 text-[#F59E0B]"
                : "border-[#222834] bg-[#090B0E] text-slate-300"
            }`}
          >
            <span className="flex items-center gap-2">
              <Zap className="h-4 w-4" /> Highlight in Flash Deals Carousel
            </span>
            <span>{isFlashDeal ? "YES" : "NO"}</span>
          </button>

          <button
            type="submit"
            disabled={uploadingImages}
            className="min-h-[48px] w-full rounded-xl bg-[#EF4444] text-sm font-extrabold text-white hover:bg-red-600 disabled:opacity-50"
          >
            {editingId ? "Save Changes" : "Publish Product"}
          </button>
        </form>
      </ResponsiveSheet>
    </div>
  );
}
