"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  KeyRound,
  Lock,
  MessageCircle,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Tag,
  Truck,
  UserCheck,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { fetchProducts } from "@/lib/data-service";
import {
  buildWhatsAppUrl,
  formatCouponBenefit,
  formatInr,
  getProductAvailableStock,
  storeConfig,
} from "@/lib/store-config";
import { getSupabaseClient } from "@/lib/supabase-client";
import { Order, PaymentMethod } from "@/lib/types";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

const INDIAN_STATES = [
  "Maharashtra",
  "Delhi NCR",
  "Karnataka",
  "Tamil Nadu",
  "Telangana",
  "Gujarat",
  "Kerala",
  "Uttar Pradesh",
  "Rajasthan",
  "West Bengal",
  "Punjab",
  "Haryana",
  "Madhya Pradesh",
  "Other Indian State",
];

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") return resolve(false);
    if (window.Razorpay) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CheckoutPage() {
  const {
    user,
    profile,
    cart,
    coupons,
    subtotalInr,
    discountInr,
    shippingInr,
    totalInr,
    freeShippingRemaining,
    appliedCoupon,
    appliedCouponObj,
    isEligibleFirstOrder,
    applyCoupon,
    verifyCouponForCheckout,
    removeCoupon,
    placeOrder,
    clearCart,
    showToast,
  } = useStore();

  const hasRazorpay = Boolean(
    process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.startsWith("rzp_")
  );

  const visibleCoupons = useMemo(
    () =>
      coupons.filter(
        (c) => c.active && (!c.firstOrderOnly || isEligibleFirstOrder)
      ),
    [coupons, isEligibleFirstOrder]
  );

  const suggestedCode =
    visibleCoupons[0]?.code ||
    coupons.find((c) => c.active)?.code ||
    storeConfig.defaultCoupon;

  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [addressLine, setAddressLine] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("Maharashtra");
  const [pincode, setPincode] = useState("");
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("WHATSAPP_UPI");
  const [couponInput, setCouponInput] = useState(
    appliedCoupon || suggestedCode
  );
  const [couponFeedback, setCouponFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [accountStatus, setAccountStatus] = useState<
    "created" | "existing" | "signed_in" | null
  >(null);

  useEffect(() => {
    if (profile) {
      setCustomerName((prev) => prev || profile.fullName || "");
      setPhone((prev) => prev || profile.phone || "");
      setEmail((prev) => prev || profile.email || user?.email || "");
      setAddressLine((prev) => prev || profile.addressLine || "");
      setCity((prev) => prev || profile.city || "");
      setStateName((prev) => profile.state || prev);
      setPincode((prev) => prev || profile.pincode || "");
    } else if (user?.email) {
      setEmail((prev) => prev || user.email || "");
    }
  }, [profile, user?.email]);

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const res = applyCoupon(couponInput, { email, phone });
    setCouponFeedback({ ok: res.ok, text: res.message });
  };

  const handleChipApply = (code: string) => {
    setCouponInput(code);
    const res = applyCoupon(code, { email, phone });
    setCouponFeedback({ ok: res.ok, text: res.message });
  };

  const progressPct = Math.min(
    100,
    Math.round(
      ((subtotalInr - discountInr) / storeConfig.freeShippingThresholdInr) * 100
    )
  );

  const autoProvisionCustomerAccount = async (): Promise<
    "created" | "existing" | "signed_in"
  > => {
    if (user) return "signed_in";

    const cleanEmail = email.trim().toLowerCase();
    const supabase = getSupabaseClient();
    if (!supabase || !cleanEmail) return "existing";

    try {
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password: storeConfig.defaultCustomerPassword,
        options: {
          data: {
            full_name: customerName.trim(),
            phone: phone.trim(),
            address_line: addressLine.trim(),
            city: city.trim(),
            state: stateName,
            pincode: pincode.trim(),
            must_change_password: true,
          },
        },
      });

      if (
        !error &&
        data.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length > 0
      ) {
        return "created";
      }
      return "existing";
    } catch {
      return "existing";
    }
  };

  const finalizeOrder = async (
    method: PaymentMethod,
    paymentStatus: "PENDING" | "PAID",
    razorpayPaymentId?: string
  ) => {
    const cleanEmail = email.trim().toLowerCase();
    const orderNumber = `ERR-${Math.floor(100000 + Math.random() * 900000)}`;

    const provStatus = await autoProvisionCustomerAccount();

    const newOrder: Order = {
      id: `ord-${Date.now()}`,
      userId: user?.id,
      orderNumber,
      customerName: customerName.trim(),
      phone: phone.trim(),
      email: cleanEmail || user?.email || undefined,
      addressLine: addressLine.trim(),
      city: city.trim(),
      state: stateName,
      pincode: pincode.trim(),
      items: cart,
      subtotalInr,
      discountInr,
      shippingInr,
      totalInr,
      couponCode: appliedCoupon || undefined,
      paymentMethod: method,
      paymentStatus,
      razorpayPaymentId,
      status: "Confirmed",
      createdAt: new Date().toISOString(),
    };

    try {
      const saved = await placeOrder(newOrder);
      clearCart();
      setAccountStatus(provStatus);
      setConfirmedOrder(saved);
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : "Unable to place order right now. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (cart.length === 0) {
      setFormError("Your bag is empty.");
      return;
    }
    if (!customerName.trim() || customerName.trim().length < 2) {
      setFormError("Please enter your full name.");
      return;
    }
    if (!/^\d{10}$/.test(phone.trim())) {
      setFormError("Please enter a valid 10-digit Indian mobile number.");
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setFormError(
        "Please enter a valid Gmail / email address (used for your order tracking account)."
      );
      return;
    }
    if (!addressLine.trim() || !city.trim()) {
      setFormError("Please enter your full delivery address and city.");
      return;
    }
    if (!/^\d{6}$/.test(pincode.trim())) {
      setFormError("Please enter a valid 6-digit Indian PIN code.");
      return;
    }

    setSubmitting(true);

    if (appliedCouponObj) {
      const couponCheck = await verifyCouponForCheckout(
        appliedCouponObj.code,
        cleanEmail,
        phone.trim()
      );
      if (!couponCheck.ok) {
        removeCoupon();
        setCouponFeedback({ ok: false, text: couponCheck.message });
        setFormError(couponCheck.message);
        setSubmitting(false);
        return;
      }
    }

    // Verify live stock availability against latest catalog before creating order
    const liveProducts = await fetchProducts();
    const qtyByProduct = new Map<string, number>();
    for (const item of cart) {
      qtyByProduct.set(
        item.productId,
        (qtyByProduct.get(item.productId) || 0) + item.qty
      );
    }
    for (const item of cart) {
      const matchedProd = liveProducts.find(
        (p) => p.id === item.productId || p.sku === item.sku
      );
      if (!matchedProd) continue;
      const avail = getProductAvailableStock(matchedProd);
      const requested = qtyByProduct.get(item.productId) || item.qty;
      if (avail <= 0) {
        setFormError(
          `${matchedProd.name} is currently Out of Stock. Please remove it from your bag to proceed.`
        );
        setSubmitting(false);
        return;
      }
      if (requested > avail) {
        setFormError(
          `Only ${avail} unit${avail === 1 ? "" : "s"} left for ${matchedProd.name}. Please adjust bag quantity.`
        );
        setSubmitting(false);
        return;
      }
    }

    if (paymentMethod === "RAZORPAY" && hasRazorpay) {
      const rzpKey = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
      const loaded = await loadRazorpayScript();
      if (loaded && window.Razorpay && rzpKey) {
        const options = {
          key: rzpKey,
          amount: totalInr * 100,
          currency: "INR",
          name: storeConfig.brandName,
          description: "Car Modification & Styling Order",
          prefill: {
            name: customerName.trim(),
            contact: phone.trim(),
            email: cleanEmail || storeConfig.supportEmail,
          },
          theme: { color: "#0F294A" },
          handler: async (response: { razorpay_payment_id?: string }) => {
            await finalizeOrder(
              "RAZORPAY",
              "PAID",
              response.razorpay_payment_id || `pay_${Date.now()}`
            );
          },
          modal: {
            ondismiss: () => {
              setSubmitting(false);
              showToast("Razorpay checkout cancelled");
            },
          },
        };
        const rzp = new window.Razorpay(options);
        rzp.open();
        return;
      }
    }

    await finalizeOrder("WHATSAPP_UPI", "PENDING");
  };

  if (confirmedOrder) {
    const accountPageUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/account#orders`
        : "https://errorautomotive.store/account#orders";

    const accountHintLines =
      accountStatus === "created"
        ? [
            ``,
            `--- Your Account Login & Tracking ---`,
            `Track Order: ${accountPageUrl}`,
            `Login Email: ${confirmedOrder.email}`,
            `Temp Password: ${storeConfig.defaultCustomerPassword}`,
            `Hint: Log in at My Account with this Gmail & password to track your order and change your password later.`,
          ]
        : accountStatus === "existing" && !confirmedOrder.userId
        ? [
            ``,
            `--- Account & Order Tracking ---`,
            `Track Order: ${accountPageUrl}`,
            `Login Email: ${confirmedOrder.email}`,
            `New User Password: ${storeConfig.defaultCustomerPassword} (use this if it's your first login, then change password in My Account)`,
          ]
        : confirmedOrder.email
        ? [
            ``,
            `--- Order Tracking ---`,
            `Customer Email: ${confirmedOrder.email}`,
            `Track Order: ${accountPageUrl}`,
          ]
        : [];

    const waSummary = [
      `NEW PREPAID ORDER — ${storeConfig.brandName}`,
      `Order ID: ${confirmedOrder.orderNumber}`,
      `Name: ${confirmedOrder.customerName}`,
      `Phone: ${confirmedOrder.phone}`,
      `Total Amount: ${formatInr(confirmedOrder.totalInr)}`,
      ...(confirmedOrder.couponCode && confirmedOrder.discountInr > 0
        ? [
            `Coupon Applied: ${confirmedOrder.couponCode} (-${formatInr(
              confirmedOrder.discountInr
            )})`,
          ]
        : []),
      `Payment Status: ${confirmedOrder.paymentStatus} (Ready to pay via UPI/WhatsApp)`,
      `Address: ${confirmedOrder.addressLine}, ${confirmedOrder.city}, ${confirmedOrder.state} - ${confirmedOrder.pincode}`,
      `Items:`,
      ...confirmedOrder.items.map(
        (i) =>
          `• ${i.qty}x ${i.name} (${i.variantLabel}) — ${formatInr(
            i.priceInr * i.qty
          )}`
      ),
      ...accountHintLines,
      ``,
      `Please share your UPI ID / QR so I can complete payment for dispatch.`,
    ].join("\n");

    const waHref = buildWhatsAppUrl(waSummary);

    return (
      <div className="mx-auto max-w-2xl px-3 py-8 sm:px-6 sm:py-12">
        <div className="rounded-2xl border border-emerald-300 bg-white p-5 text-center sm:p-8">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
            <CheckCircle2 className="h-8 w-8" />
          </div>

          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-extrabold text-emerald-800">
            {confirmedOrder.paymentStatus === "PAID"
              ? "ORDER CONFIRMED & PAID"
              : "ORDER SAVED • COMPLETE PAYMENT ON WHATSAPP"}
          </span>

          <h1 className="mt-3 font-display text-2xl font-extrabold text-[#111318] sm:text-3xl">
            Thank You, {confirmedOrder.customerName}!
          </h1>
          <p className="mt-1.5 text-sm text-zinc-600">
            Order{" "}
            <strong className="tabular-nums text-[#0F294A]">
              {confirmedOrder.orderNumber}
            </strong>{" "}
            is saved. Chat with us on WhatsApp to complete prepaid UPI payment — we dispatch immediately after payment confirmation.
          </p>

          {/* Auto-Created Account Notice with WELCOMEERROR hint */}
          {(accountStatus === "created" ||
            accountStatus === "existing" ||
            accountStatus === "signed_in") && (
            <div className="mt-5 rounded-2xl border border-[#0F294A]/20 bg-sky-50 p-4 text-left text-xs text-[#0F294A]">
              <p className="flex items-center gap-1.5 font-display text-sm font-extrabold">
                <KeyRound className="h-4 w-4 shrink-0" />
                {accountStatus === "created"
                  ? "Account Created Automatically for Order Tracking!"
                  : accountStatus === "existing"
                  ? "Track Your Order Online in My Account"
                  : "Order Linked to Your Account!"}
              </p>
              <p className="mt-1 leading-relaxed text-zinc-700">
                {accountStatus === "created" || accountStatus === "existing" ? (
                  <>
                    Log in at{" "}
                    <Link href="/account#orders" className="font-bold underline">
                      My Orders &amp; Account
                    </Link>{" "}
                    with{" "}
                    <strong className="text-[#111318]">{confirmedOrder.email}</strong>
                    {accountStatus === "created"
                      ? " and temporary password "
                      : " (new customer temp password: "}
                    <code className="rounded bg-white px-1.5 py-0.5 font-extrabold text-[#0F294A]">
                      {storeConfig.defaultCustomerPassword}
                    </code>
                    {accountStatus === "created"
                      ? ", then set your own private password. (Included in your WhatsApp message too.)"
                      : ", or your saved password). Included in your WhatsApp message too."}
                  </>
                ) : (
                  <>
                    Your order is saved under{" "}
                    <strong className="text-[#111318]">{confirmedOrder.email}</strong>.
                    You can view &amp; track courier updates anytime in{" "}
                    <Link href="/account#orders" className="font-bold underline">
                      My Orders
                    </Link>
                    .
                  </>
                )}
              </p>
            </div>
          )}

          <div className="mt-5 space-y-2 rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] p-4 text-left text-xs">
            <div className="flex justify-between">
              <span className="text-zinc-500">Payment Mode</span>
              <span className="font-bold text-[#111318]">
                {confirmedOrder.paymentMethod === "RAZORPAY"
                  ? `Razorpay UPI/Card (${confirmedOrder.paymentStatus})`
                  : `WhatsApp UPI Prepaid (${confirmedOrder.paymentStatus})`}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Shipping To</span>
              <span className="text-right font-semibold text-[#111318]">
                {confirmedOrder.city}, {confirmedOrder.state} -{" "}
                {confirmedOrder.pincode}
              </span>
            </div>
            <div className="flex justify-between border-t border-[#E4E4E7] pt-2 text-sm font-extrabold">
              <span className="text-[#111318]">Total Payable</span>
              <span className="tabular-nums text-[#0F294A]">
                {formatInr(confirmedOrder.totalInr)}
              </span>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white transition hover:bg-emerald-700"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Chat &amp; Pay on WhatsApp</span>
            </a>

            <Link
              href="/account"
              className="flex min-h-[48px] flex-1 items-center justify-center rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-4 text-xs font-bold text-[#111318] hover:bg-zinc-200"
            >
              Go to My Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-20 text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#ECEDEF] bg-[#F4F5F7] text-zinc-500">
          <ShoppingBag className="h-7 w-7" />
        </div>
        <h1 className="font-display text-2xl font-extrabold text-[#111318]">
          Your Bag is Empty
        </h1>
        <p className="mt-2 text-sm text-zinc-500">
          Add items to your bag before proceeding to checkout.
        </p>
        <Link
          href="/products"
          className="mt-6 inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#0F294A] px-6 text-xs font-bold text-white hover:bg-[#091B33]"
        >
          Browse Catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-3 pt-4 pb-16 sm:px-6 sm:pt-6">
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/"
          className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-zinc-600 hover:text-[#111318]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Store
        </Link>

        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500">
          <Lock className="h-3.5 w-3.5 text-[#0F294A]" /> Prepaid Checkout (No COD)
        </span>
      </div>

      {/* Account Sign-In / Auto-Account Info Strip */}
      {user ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
          <div className="flex items-center gap-2 font-semibold">
            <UserCheck className="h-4 w-4 text-emerald-700" />
            <span>
              Signed in as <strong>{user.email}</strong> — order will appear in My Orders
            </span>
          </div>
          <Link href="/account" className="font-bold text-emerald-800 underline">
            Account
          </Link>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#ECEDEF] bg-[#F4F5F7] px-4 py-3 text-xs text-zinc-700">
          <span>
            New here? Enter your Gmail below — we&apos;ll auto-create your order tracking account with temp password{" "}
            <strong className="text-[#0F294A]">
              {storeConfig.defaultCustomerPassword}
            </strong>
            .
          </span>
          <Link
            href="/account"
            className="rounded-lg bg-[#0F294A] px-3 py-1.5 text-xs font-bold text-white"
          >
            Existing User Sign In
          </Link>
        </div>
      )}

      {/* Free Shipping Bar */}
      <div className="rounded-2xl border border-[#ECEDEF] bg-white p-3.5">
        <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold">
          <Truck className="h-4 w-4 text-[#0F294A]" />
          {freeShippingRemaining === 0 ? (
            <span className="text-emerald-700">
              Unlocked FREE Express Pan-India Shipping!
            </span>
          ) : (
            <span className="text-[#111318]">
              Add{" "}
              <strong className="tabular-nums text-[#0F294A]">
                {formatInr(freeShippingRemaining)}
              </strong>{" "}
              more for FREE Express Shipping
            </span>
          )}
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F4F5F7]">
          <div
            className="h-full rounded-full bg-[#0F294A] transition-all"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Shipping + Prepaid Payment */}
        <form
          onSubmit={handleSubmitOrder}
          className="min-w-0 space-y-5 lg:col-span-7"
        >
          <div className="min-w-0 space-y-4 overflow-hidden rounded-2xl border border-[#ECEDEF] bg-white p-4 sm:p-6">
            <h1 className="font-display text-lg font-extrabold text-[#111318] sm:text-xl">
              Shipping &amp; Account Details
            </h1>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-zinc-700">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Rohan Sharma"
                  className="min-h-[44px] w-full min-w-0 rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3 text-base text-[#111318] placeholder:text-zinc-400 focus:border-[#0F294A] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-zinc-700">
                  WhatsApp Mobile (10 digits) *
                </label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                  placeholder="e.g. 9820112233"
                  className="min-h-[44px] w-full min-w-0 rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3 text-base text-[#111318] placeholder:text-zinc-400 focus:border-[#0F294A] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="min-w-0">
              <label className="mb-1 block text-xs font-semibold text-zinc-700">
                Gmail / Email Address (Order Tracking) *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@gmail.com"
                className="min-h-[44px] w-full min-w-0 rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3 text-base text-[#111318] placeholder:text-zinc-400 focus:border-[#0F294A] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="min-w-0">
              <label className="mb-1 block text-xs font-semibold text-zinc-700">
                House / Street Address &amp; Landmark *
              </label>
              <input
                type="text"
                required
                value={addressLine}
                onChange={(e) => setAddressLine(e.target.value)}
                placeholder="Flat / House No., Building, Road, Landmark"
                className="min-h-[44px] w-full min-w-0 rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3 text-base text-[#111318] placeholder:text-zinc-400 focus:border-[#0F294A] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-zinc-700">
                  City *
                </label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Mumbai"
                  className="min-h-[44px] w-full min-w-0 rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3 text-base text-[#111318] placeholder:text-zinc-400 focus:border-[#0F294A] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-zinc-700">
                  State *
                </label>
                <select
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="min-h-[44px] w-full max-w-full min-w-0 rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3 text-base text-[#111318] focus:border-[#0F294A] focus:bg-white focus:outline-none"
                >
                  {INDIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold text-zinc-700">
                  6-Digit PIN Code *
                </label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={pincode}
                  onChange={(e) =>
                    setPincode(e.target.value.replace(/\D/g, ""))
                  }
                  placeholder="e.g. 400053"
                  className="min-h-[44px] w-full min-w-0 rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3 text-base text-[#111318] placeholder:text-zinc-400 focus:border-[#0F294A] focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Payment Method: WhatsApp Prepaid Chat (No COD) */}
          <div className="min-w-0 space-y-4 overflow-hidden rounded-2xl border border-[#ECEDEF] bg-white p-4 sm:p-6">
            <div>
              <h2 className="font-display text-lg font-extrabold text-[#111318] sm:text-xl">
                Payment Mode (Prepaid Only)
              </h2>
              <p className="mt-1 text-xs text-zinc-500">
                No Cash on Delivery. Items dispatch only after payment confirmation via WhatsApp UPI chat.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setPaymentMethod("WHATSAPP_UPI")}
                className={`flex min-h-[72px] items-center gap-3 rounded-xl border p-3.5 text-left transition ${
                  paymentMethod === "WHATSAPP_UPI"
                    ? "border-emerald-500 bg-emerald-50 text-[#111318]"
                    : "border-[#ECEDEF] bg-[#F4F5F7] text-[#111318] hover:border-emerald-300"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                    paymentMethod === "WHATSAPP_UPI"
                      ? "border-emerald-600"
                      : "border-zinc-400"
                  }`}
                >
                  {paymentMethod === "WHATSAPP_UPI" && (
                    <span className="h-2 w-2 rounded-full bg-emerald-600" />
                  )}
                </span>
                <MessageCircle
                  className="h-6 w-6 shrink-0 text-emerald-700"
                />
                <div>
                  <p className="text-sm font-bold">Pay on WhatsApp (UPI / QR)</p>
                  <p className="text-[11px] text-zinc-600">
                    Chat with {storeConfig.phoneDisplay}, pay UPI &amp; dispatch
                  </p>
                </div>
              </button>

              {hasRazorpay && (
                <button
                  type="button"
                  onClick={() => setPaymentMethod("RAZORPAY")}
                  className={`flex min-h-[72px] items-center gap-3 rounded-xl border p-3.5 text-left transition ${
                    paymentMethod === "RAZORPAY"
                      ? "border-sky-500 bg-sky-50 text-[#111318]"
                      : "border-[#ECEDEF] bg-[#F4F5F7] text-[#111318] hover:border-sky-300"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                      paymentMethod === "RAZORPAY"
                        ? "border-sky-600"
                        : "border-zinc-400"
                    }`}
                  >
                    {paymentMethod === "RAZORPAY" && (
                      <span className="h-2 w-2 rounded-full bg-sky-600" />
                    )}
                  </span>
                  <CreditCard
                    className="h-6 w-6 shrink-0 text-sky-700"
                  />
                  <div>
                    <p className="text-sm font-bold">Razorpay (UPI / Cards)</p>
                    <p className="text-[11px] text-zinc-600">
                      GPay, PhonePe, Paytm, RuPay &amp; Cards
                    </p>
                  </div>
                </button>
              )}
            </div>

            <div className="flex items-start gap-2 rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] p-3 text-xs text-zinc-600">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0F294A]" />
              <span>
                After clicking below, your order is logged in our system and WhatsApp opens with your Order ID &amp; item list so you can pay via UPI before dispatch.
              </span>
            </div>

            {formError && (
              <p
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700"
              >
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex min-h-[50px] w-full items-center justify-center rounded-xl bg-[#0F294A] px-6 text-sm font-extrabold text-white transition hover:bg-[#091B33] disabled:opacity-50"
            >
              {submitting
                ? "Saving Order..."
                : paymentMethod === "RAZORPAY" && hasRazorpay
                ? `Pay ${formatInr(totalInr)} via Razorpay`
                : `Confirm Order & Pay on WhatsApp • ${formatInr(totalInr)}`}
            </button>
          </div>
        </form>

        {/* Right: Order Summary & Coupon */}
        <aside className="min-w-0 space-y-4 lg:col-span-5">
          <div className="min-w-0 space-y-4 overflow-hidden rounded-2xl border border-[#ECEDEF] bg-white p-4 sm:p-5">
            <h2 className="font-display text-base font-extrabold text-[#111318] sm:text-lg">
              Order Summary ({cart.reduce((s, i) => s + i.qty, 0)} items)
            </h2>

            <div className="space-y-2.5">
              {cart.map((item) => (
                <div
                  key={item.key}
                  className="flex min-w-0 items-center gap-3 rounded-xl bg-[#F4F5F7] p-2.5"
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    className="h-14 w-14 shrink-0 rounded-lg bg-[#111419] object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-[#111318]">
                      {item.name}
                    </p>
                    <p className="truncate text-[11px] text-zinc-500">
                      {item.variantLabel} • Qty {item.qty}
                    </p>
                  </div>
                  <span className="tabular-nums shrink-0 text-xs font-extrabold text-[#111318]">
                    {formatInr(item.priceInr * item.qty)}
                  </span>
                </div>
              ))}
            </div>

            {/* Coupon Box + Available Offer Chips */}
            <form onSubmit={handleApplyCoupon} className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-1.5 text-xs font-bold text-[#0F294A]">
                  <Tag className="h-3.5 w-3.5" /> Promo Coupon
                </label>
                {appliedCouponObj && (
                  <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                    {formatCouponBenefit(appliedCouponObj)}
                  </span>
                )}
              </div>

              <div className="flex min-w-0 gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder={suggestedCode}
                  className="min-h-[42px] min-w-0 flex-1 rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-3 text-base font-bold uppercase text-[#111318] focus:border-[#0F294A] focus:bg-white focus:outline-none"
                />
                {appliedCoupon ? (
                  <button
                    type="button"
                    onClick={() => {
                      removeCoupon();
                      setCouponFeedback({ ok: true, text: "Coupon removed." });
                    }}
                    className="min-h-[42px] rounded-xl border border-[#ECEDEF] bg-[#F4F5F7] px-4 text-xs font-bold text-[#111318]"
                  >
                    Remove
                  </button>
                ) : (
                  <button
                    type="submit"
                    className="min-h-[42px] rounded-xl bg-[#0F294A] px-4 text-xs font-bold text-white"
                  >
                    Apply
                  </button>
                )}
              </div>

              {visibleCoupons.length > 0 && (
                <div className="space-y-1.5 rounded-xl border border-dashed border-[#0F294A]/25 bg-[#F4F7FC] p-2.5">
                  <p className="text-[11px] font-bold text-[#0F294A]">
                    Available Offers (tap to apply)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {visibleCoupons.map((c) => {
                      const activeChip = appliedCouponObj?.id === c.id;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => handleChipApply(c.code)}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                            activeChip
                              ? "border-emerald-600 bg-emerald-600 text-white"
                              : "border-[#0F294A]/20 bg-white text-[#0F294A] hover:border-[#0F294A]"
                          }`}
                        >
                          {c.firstOrderOnly && (
                            <Sparkles className="h-3 w-3 shrink-0" />
                          )}
                          <span>{c.code}</span>
                          <span className="opacity-80">
                            • {formatCouponBenefit(c)}
                          </span>
                          {c.minOrderInr > 0 && (
                            <span className="opacity-75">
                              (Min {formatInr(c.minOrderInr)})
                            </span>
                          )}
                          {c.firstOrderOnly && (
                            <span
                              className={`rounded px-1 py-0.5 text-[9px] font-extrabold uppercase ${
                                activeChip
                                  ? "bg-white/20 text-white"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              1st Order
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {appliedCouponObj &&
                appliedCouponObj.minOrderInr > 0 &&
                subtotalInr < appliedCouponObj.minOrderInr && (
                  <p className="text-[11px] font-semibold text-amber-700">
                    Minimum order {formatInr(appliedCouponObj.minOrderInr)} required for{" "}
                    {appliedCouponObj.code}. Add{" "}
                    {formatInr(appliedCouponObj.minOrderInr - subtotalInr)} more.
                  </p>
                )}

              {couponFeedback && (
                <p
                  className={`text-[11px] font-semibold ${
                    couponFeedback.ok ? "text-emerald-700" : "text-red-600"
                  }`}
                >
                  {couponFeedback.text}
                </p>
              )}
            </form>

            {/* Totals */}
            <div className="space-y-1.5 border-t border-[#ECEDEF] pt-3 text-xs">
              <div className="flex justify-between text-zinc-600">
                <span>Items Subtotal</span>
                <span className="tabular-nums font-medium text-[#111318]">
                  {formatInr(subtotalInr)}
                </span>
              </div>
              {discountInr > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Coupon Discount ({appliedCoupon})</span>
                  <span className="tabular-nums font-semibold">
                    -{formatInr(discountInr)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-zinc-600">
                <span>Express Pan-India Shipping</span>
                <span className="tabular-nums font-medium text-[#111318]">
                  {shippingInr === 0 ? "FREE" : formatInr(shippingInr)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#ECEDEF] pt-2.5 text-base font-extrabold text-[#111318]">
                <span>Total Payable</span>
                <span className="tabular-nums text-[#0F294A]">
                  {formatInr(totalInr)}
                </span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
