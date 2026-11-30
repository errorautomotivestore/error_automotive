import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { CartSheet } from "@/components/cart/CartSheet";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { MobileBottomBar } from "@/components/layout/MobileBottomBar";
import { StoreProvider } from "@/components/providers/StoreProvider";
import { InstallPrompt } from "@/components/pwa/InstallPrompt";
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
    "Aftermarket car modification & performance accessories. Body kits, LED lighting, air intakes, caliper covers, gear knobs & audio. COD & UPI available.",
  applicationName: storeConfig.brandName,
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: storeConfig.brandName,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#090B0E",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${jakarta.variable} ${inter.variable}`}>
      <body className="bg-[#090B0E] text-slate-100 antialiased selection:bg-[#EF4444] selection:text-white">
        <StoreProvider>
          <ServiceWorkerRegistrar />
          <InstallPrompt />
          <Header />
          <main className="min-h-[70dvh] pb-20 md:pb-0">{children}</main>
          <Footer />
          <MobileBottomBar />
          <CartSheet />
          <FilterSheet />
        </StoreProvider>
      </body>
    </html>
  );
}
