import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { CartSheet } from "@/components/cart/CartSheet";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { MobileBottomBar } from "@/components/layout/MobileBottomBar";
import { MobileMenuDrawer } from "@/components/layout/MobileMenuDrawer";
import { StoreProvider } from "@/components/providers/StoreProvider";
import { ServiceWorkerRegistrar } from "@/components/pwa/ServiceWorkerRegistrar";
import { FilterSheet } from "@/components/store/FilterSheet";
import { storeConfig } from "@/lib/store-config";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: `${storeConfig.brandName} | ${storeConfig.tagline}`,
    template: `%s | ${storeConfig.brandName}`,
  },
  description:
    "Aftermarket car modification & performance accessories. Body kits, LED lighting, air intakes, caliper covers, gear knobs & audio. Prepaid WhatsApp UPI checkout.",
  applicationName: storeConfig.brandName,
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: storeConfig.brandName,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0B0D11",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabaseOrigin = process.env.NEXT_PUBLIC_SUPABASE_URL;

  return (
    <html lang="en" className={`${jakarta.variable} ${inter.variable}`}>
      {supabaseOrigin && (
        <head>
          <link rel="preconnect" href={supabaseOrigin} crossOrigin="anonymous" />
          <link rel="dns-prefetch" href={supabaseOrigin} />
        </head>
      )}
      <body className="bg-white text-[#111318] antialiased selection:bg-[#0F294A] selection:text-white">
        <StoreProvider>
          <ServiceWorkerRegistrar />
          <Header />
          <main className="min-h-[70dvh] pb-20 md:pb-0">{children}</main>
          <Footer />
          <MobileBottomBar />
          <MobileMenuDrawer />
          <CartSheet />
          <FilterSheet />
        </StoreProvider>
      </body>
    </html>
  );
}
