# Error Automotive

Mobile-first, cross-platform car modification & performance accessories storefront built with **Next.js (App Router)**, **TypeScript**, and **Tailwind CSS**.

## Features
- **Category-First Storefront**: Borderless dark-garage UI across 8 modification categories (*Body Kits & Exterior*, *LED & Ambient Lighting*, *Performance Air Filters*, *Caliper Covers & Wheel Caps*, *Gear Knobs & Interior*, *Car Audio & Speakers*, *Chargers & Gadgets*, *Suspension & Utility*).
- **Mobile-First App Experience**: PWA (`app/manifest.ts`, `public/sw.js`), iOS/Android install banner, 4-tab fixed mobile bottom bar (`Home`, `Categories`, `Cart`, `WhatsApp`), and slide-up bottom sheets (`<768px`) / side drawers (`>=768px`).
- **Product Detail & Checkout**: Swipeable image gallery, variant selector, 6-digit PIN delivery ETA checker, continuous unboxing video policy notice, `ERROR10` coupon support, **Cash on Delivery (COD)** & **Razorpay (UPI/Cards)** checkout, and WhatsApp order summary.
- **Admin Dashboard (`/admin`)**: Protected console (`ERROR2025` default PIN) to manage products, categories, flash deals, and order statuses (`Confirmed` → `Packed` → `Dispatched` → `Delivered`).
- **Zero-500 Vercel Ready**: Falls back cleanly to seeded catalog data (`lib/seed-products.ts`) and `localStorage` when Supabase or Razorpay environment variables are omitted.

## Getting Started

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Environment Variables (Optional)
Copy `.env.example` to `.env.local` to connect live services:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_RAZORPAY_KEY_ID`
- `NEXT_PUBLIC_WHATSAPP_NUMBER` (defaults to `919037014965`)
- `NEXT_PUBLIC_ADMIN_PIN` (defaults to `ERROR2025`)

If using Supabase, execute `supabase/schema.sql` in your Supabase SQL Editor.

## Production Build & Vercel Deployment

```bash
npm run lint
npm run build
```

Connect this repository to Vercel with Root Directory `./` and Framework Preset **Next.js**.
