"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Banknote,
  CheckCircle2,
  CreditCard,
  Lock,
  MessageCircle,
  ShoppingBag,
  Tag,
  Truck,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { buildWhatsAppUrl, formatInr, storeConfig } from "@/lib/store-config";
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
    cart,
    subtotalInr,
    discountInr,
    shippingInr,
    totalInr,
    freeShippingRemaining,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    placeOrder,
    clearCart,
    showToast,
  } = useStore();

  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [addressLine, setAddressLine] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("Maharashtra");
  const [pincode, setPincode] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("COD");
  const [couponInput, setCouponInput] = useState(
    appliedCoupon || storeConfig.defaultCoupon
  );
  const [couponFeedback, setCouponFeedback] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const progressPct = Math.min(
    100,
    Math.round(
      ((subtotalInr - discountInr) / storeConfig.freeShippingThresholdInr) * 100
    )
  );

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const res = applyCoupon(couponInput);
    setCouponFeedback(res.message);
  };

  const finalizeOrder = async (
    method: PaymentMethod,
    paymentStatus: "PENDING" | "PAID",
    razorpayPaymentId?: string
  ) => {
    const orderNumber = `ERR-${Math.floor(100000 + Math.random() * 900000)}`;
    const newOrder: Order = {
      id: `ord-${Date.now()}`,
      orderNumber,
      customerName: customerName.trim(),
      phone: phone.trim(),
      email: email.trim() || undefined,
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

    await placeOrder(newOrder);
    clearCart();
    setConfirmedOrder(newOrder);
    setSubmitting(false);
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (cart.length === 0) {
      setFormError("Your cart is empty.");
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
    if (!addressLine.trim() || !city.trim()) {
      setFormError("Please enter your full delivery address and city.");
      return;
    }
    if (!/^\d{6}$/.test(pincode.trim())) {
      setFormError("Please enter a valid 6-digit Indian PIN code.");
      return;
    }

    setSubmitting(true);

    if (paymentMethod === "COD") {
      await finalizeOrder("COD", "PENDING");
      return;
    }

    const rzpKey = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    if (rzpKey && rzpKey.startsWith("rzp_")) {
      const loaded = await loadRazorpayScript();
      if (loaded && window.Razorpay) {
        const options = {
          key: rzpKey,
          amount: totalInr * 100,
          currency: "INR",
          name: storeConfig.brandName,
          description: "Car Modification & Styling Order",
          prefill: {
            name: customerName.trim(),
            contact: phone.trim(),
            email: email.trim() || storeConfig.supportEmail,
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

    await finalizeOrder("RAZORPAY", "PAID", `pay_demo_${Date.now()}`);
  };

  if (confirmedOrder) {
    const waSummary = [
      `NEW ORDER — ${storeConfig.brandName}`,
      `Order ID: ${confirmedOrder.orderNumber}`,
      `Name: ${confirmedOrder.customerName}`,
      `Phone: ${confirmedOrder.phone}`,
      `Payment: ${confirmedOrder.paymentMethod} (${confirmedOrder.paymentStatus})`,
      `Total: ${formatInr(confirmedOrder.totalInr)}`,
      `Address: ${confirmedOrder.addressLine}, ${confirmedOrder.city}, ${confirmedOrder.state} - ${confirmedOrder.pincode}`,
      `Items:`,
      ...confirmedOrder.items.map(
        (i) =>
          `• ${i.qty}x ${i.name} (${i.variantLabel}) — ${formatInr(
            i.priceInr * i.qty
          )}`
      ),
    ].join("\n");

    const waHref = buildWhatsAppUrl(waSummary);

    return (
      <div className="mx-auto max-w-2xl px-3 py-8 sm:px-6 sm:py-12">
        <div className="rounded-md border border-emerald-300 bg-white p-5 text-center sm:p-8">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-md bg-emerald-50 text-emerald-700">
            <CheckCircle2 className="h-8 w-8" />
          </div>

          <span className="rounded border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-extrabold text-emerald-800">
            ORDER CONFIRMED
          </span>

          <h1 className="mt-3 font-display text-2xl font-extrabold text-[#18181B] sm:text-3xl">
            Thank You, {confirmedOrder.customerName}!
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Order{" "}
            <strong className="tabular-nums text-[#0F294A]">
              {confirmedOrder.orderNumber}
            </strong>{" "}
            is locked in for 24-hour dispatch.
          </p>

          <div className="mt-6 space-y-2 rounded border border-[#E4E4E7] bg-[#F9FAFB] p-4 text-left text-xs">
            <div className="flex justify-between">
              <span className="text-zinc-500">Payment Mode</span>
              <span className="font-bold text-[#18181B]">
                {confirmedOrder.paymentMethod === "COD"
                  ? "Cash on Delivery (Pay at Doorstep)"
                  : `Razorpay UPI/Card (${confirmedOrder.paymentStatus})`}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Shipping To</span>
              <span className="text-right font-semibold text-[#18181B]">
                {confirmedOrder.city}, {confirmedOrder.state} -{" "}
                {confirmedOrder.pincode}
              </span>
            </div>
            <div className="flex justify-between border-t border-[#E4E4E7] pt-2 text-sm font-extrabold">
              <span className="text-[#18181B]">Order Total</span>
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
              className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded bg-emerald-600 px-4 text-xs font-bold text-white transition hover:bg-emerald-700"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Send Order Details on WhatsApp</span>
            </a>

            <Link
              href="/"
              className="flex min-h-[48px] flex-1 items-center justify-center rounded border border-[#D4D4D8] bg-white px-4 text-xs font-bold text-[#18181B] hover:border-[#18181B]"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-20 text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-md border border-[#E4E4E7] bg-white text-zinc-500">
          <ShoppingBag className="h-7 w-7" />
        </div>
        <h1 className="font-display text-2xl font-extrabold text-[#18181B]">
          Your Bag is Empty
        </h1>
        <p className="mt-2 text-sm text-zinc-500">
          Add items to your bag before proceeding to checkout.
        </p>
        <Link
          href="/products"
          className="mt-6 inline-flex min-h-[46px] items-center gap-2 rounded bg-[#0F294A] px-6 text-xs font-bold text-white hover:bg-[#091B33]"
        >
          <ArrowLeft className="h-4 w-4" />
          Browse Catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-3 pt-4 pb-16 sm:px-6 sm:pt-6">
      <div className="mb-5 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded border border-[#D4D4D8] bg-white px-3 text-xs font-bold text-[#18181B]"
        >
          <ArrowLeft className="h-4 w-4 text-[#0F294A]" />
          <span>Back to Store</span>
        </Link>

        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
          <Lock className="h-3.5 w-3.5" /> 1-Page Express Checkout
        </span>
      </div>

      {/* Free Shipping Progress Bar */}
      <div className="mb-6 rounded-md border border-[#E4E4E7] bg-white p-4">
        <div className="mb-2 flex items-center gap-2 text-xs font-bold sm:text-sm">
          <Truck className="h-4 w-4 text-[#0F294A]" />
          {freeShippingRemaining === 0 ? (
            <span className="text-emerald-700">
              Unlocked FREE Pan-India Express Shipping!
            </span>
          ) : (
            <span className="text-[#18181B]">
              Add{" "}
              <strong className="tabular-nums text-[#0F294A]">
                {formatInr(freeShippingRemaining)}
              </strong>{" "}
              more for FREE Express Shipping (saves ₹{storeConfig.standardShippingInr})
            </span>
          )}
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-200">
          <div
            className="h-full rounded-full bg-[#0F294A] transition-all"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Shipping + Payment Form */}
        <form
          onSubmit={handleSubmitOrder}
          className="space-y-5 lg:col-span-7"
          noValidate
        >
          <div className="space-y-4 rounded-md border border-[#E4E4E7] bg-white p-4 sm:p-6">
            <h1 className="font-display text-lg font-extrabold text-[#18181B] sm:text-xl">
              1. Delivery Details
            </h1>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-zinc-700">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Rohan Sharma"
                  className="min-h-[46px] w-full rounded border border-[#D4D4D8] bg-[#F9FAFB] px-3.5 text-base text-[#18181B] placeholder:text-zinc-400 focus:border-[#18181B] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-zinc-700">
                  10-Digit Mobile (WhatsApp Updates) *
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                  placeholder="9876543210"
                  className="min-h-[46px] w-full rounded border border-[#D4D4D8] bg-[#F9FAFB] px-3.5 text-base text-[#18181B] placeholder:text-zinc-400 focus:border-[#18181B] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-zinc-700">
                  Email (Optional)
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="rohan@example.in"
                  className="min-h-[46px] w-full rounded border border-[#D4D4D8] bg-[#F9FAFB] px-3.5 text-base text-[#18181B] placeholder:text-zinc-400 focus:border-[#18181B] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-zinc-700">
                  House / Street / Landmark *
                </label>
                <input
                  type="text"
                  required
                  value={addressLine}
                  onChange={(e) => setAddressLine(e.target.value)}
                  placeholder="Flat 402, Torque Heights, Near Metro Station"
                  className="min-h-[46px] w-full rounded border border-[#D4D4D8] bg-[#F9FAFB] px-3.5 text-base text-[#18181B] placeholder:text-zinc-400 focus:border-[#18181B] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-zinc-700">
                  City *
                </label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Mumbai / Bengaluru / Delhi"
                  className="min-h-[46px] w-full rounded border border-[#D4D4D8] bg-[#F9FAFB] px-3.5 text-base text-[#18181B] placeholder:text-zinc-400 focus:border-[#18181B] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-zinc-700">
                  6-Digit PIN Code *
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
                  placeholder="400053"
                  className="min-h-[46px] w-full rounded border border-[#D4D4D8] bg-[#F9FAFB] px-3.5 text-base text-[#18181B] placeholder:text-zinc-400 focus:border-[#18181B] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-zinc-700">
                  State *
                </label>
                <select
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="min-h-[46px] w-full rounded border border-[#D4D4D8] bg-[#F9FAFB] px-3.5 text-base text-[#18181B] focus:border-[#18181B] focus:outline-none"
                >
                  {INDIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* 2. Payment Method */}
          <div className="space-y-3 rounded-md border border-[#E4E4E7] bg-white p-4 sm:p-6">
            <h2 className="font-display text-lg font-extrabold text-[#18181B] sm:text-xl">
              2. Payment Method
            </h2>

            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setPaymentMethod("COD")}
                className={`flex min-h-[66px] items-center gap-3 rounded border p-3.5 text-left transition ${
                  paymentMethod === "COD"
                    ? "border-[#18181B] bg-[#18181B] text-white"
                    : "border-[#D4D4D8] bg-white text-[#18181B] hover:border-zinc-500"
                }`}
              >
                <Banknote
                  className={`h-6 w-6 shrink-0 ${
                    paymentMethod === "COD" ? "text-[#F59E0B]" : "text-amber-600"
                  }`}
                />
                <div>
                  <p className="text-sm font-bold">Cash on Delivery (COD)</p>
                  <p
                    className={`text-[11px] ${
                      paymentMethod === "COD" ? "text-zinc-300" : "text-zinc-500"
                    }`}
                  >
                    Pay cash or UPI at doorstep • ₹0 COD Fee
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod("RAZORPAY")}
                className={`flex min-h-[66px] items-center gap-3 rounded border p-3.5 text-left transition ${
                  paymentMethod === "RAZORPAY"
                    ? "border-[#18181B] bg-[#18181B] text-white"
                    : "border-[#D4D4D8] bg-white text-[#18181B] hover:border-zinc-500"
                }`}
              >
                <CreditCard
                  className={`h-6 w-6 shrink-0 ${
                    paymentMethod === "RAZORPAY"
                      ? "text-emerald-400"
                      : "text-emerald-600"
                  }`}
                />
                <div>
                  <p className="text-sm font-bold">Razorpay (UPI / Cards)</p>
                  <p
                    className={`text-[11px] ${
                      paymentMethod === "RAZORPAY"
                        ? "text-zinc-300"
                        : "text-zinc-500"
                    }`}
                  >
                    GPay, PhonePe, Paytm, RuPay &amp; Cards
                  </p>
                </div>
              </button>
            </div>

            {formError && (
              <p
                role="alert"
                className="rounded border border-red-300 bg-red-50 px-3 py-2 text-xs font-bold text-[#DC2626]"
              >
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex min-h-[50px] w-full items-center justify-center rounded bg-[#0F294A] px-6 text-sm font-extrabold text-white transition hover:bg-[#091B33] disabled:opacity-50"
            >
              {submitting
                ? "Confirming Order..."
                : paymentMethod === "COD"
                ? `Place COD Order • ${formatInr(totalInr)}`
                : `Pay ${formatInr(totalInr)} via Razorpay`}
            </button>
          </div>
        </form>

        {/* Right: Order Summary & Coupon */}
        <aside className="space-y-4 lg:col-span-5">
          <div className="space-y-4 rounded-md border border-[#E4E4E7] bg-white p-4 sm:p-5">
            <h2 className="font-display text-base font-extrabold text-[#18181B] sm:text-lg">
              Order Summary ({cart.reduce((s, i) => s + i.qty, 0)} items)
            </h2>

            <div className="space-y-3">
              {cart.map((item) => (
                <div
                  key={item.key}
                  className="flex items-center gap-3 rounded border border-[#E4E4E7] bg-[#F9FAFB] p-2.5"
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    className="h-14 w-14 shrink-0 rounded border border-[#E4E4E7] bg-[#111419] object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-[#18181B]">
                      {item.name}
                    </p>
                    <p className="text-[11px] text-zinc-500">
                      {item.variantLabel} • Qty {item.qty}
                    </p>
                  </div>
                  <span className="tabular-nums text-xs font-extrabold text-[#18181B]">
                    {formatInr(item.priceInr * item.qty)}
                  </span>
                </div>
              ))}
            </div>

            {/* Coupon Box */}
            <form onSubmit={handleApplyCoupon} className="space-y-2">
              <label className="flex items-center gap-1.5 text-xs font-bold text-amber-800">
                <Tag className="h-3.5 w-3.5" /> Promo Coupon
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder={storeConfig.defaultCoupon}
                  className="min-h-[44px] flex-1 rounded border border-[#D4D4D8] bg-[#F9FAFB] px-3 text-base font-bold uppercase text-[#18181B] placeholder:text-zinc-400 focus:border-[#18181B] focus:outline-none"
                />
                {appliedCoupon ? (
                  <button
                    type="button"
                    onClick={() => {
                      removeCoupon();
                      setCouponFeedback("Coupon removed.");
                    }}
                    className="min-h-[44px] rounded border border-[#D4D4D8] bg-white px-4 text-xs font-bold text-[#18181B]"
                  >
                    Remove
                  </button>
                ) : (
                  <button
                    type="submit"
                    className="min-h-[44px] rounded bg-[#18181B] px-4 text-xs font-bold text-white"
                  >
                    Apply
                  </button>
                )}
              </div>
              {couponFeedback && (
                <p className="text-[11px] font-semibold text-zinc-600">
                  {couponFeedback}
                </p>
              )}
            </form>

            {/* Totals */}
            <div className="space-y-1.5 border-t border-[#E4E4E7] pt-3 text-xs">
              <div className="flex justify-between text-zinc-600">
                <span>Items Subtotal</span>
                <span className="tabular-nums font-medium text-[#18181B]">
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
                <span className="tabular-nums font-medium text-[#18181B]">
                  {shippingInr === 0 ? "FREE" : formatInr(shippingInr)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#E4E4E7] pt-2.5 text-base font-extrabold text-[#18181B]">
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
