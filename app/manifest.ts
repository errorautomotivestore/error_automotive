import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ERROR AUTOMOTIVE",
    short_name: "ERROR AUTO",
    description: "Performance & Street Styling Accessories for Indian Cars",
    start_url: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#F4F4F2",
    theme_color: "#1C2127",
    categories: ["shopping", "automotive", "lifestyle"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icons/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
