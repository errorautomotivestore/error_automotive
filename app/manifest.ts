import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ERROR AUTOMOTIVE",
    short_name: "ERROR AUTO",
    description: "Performance & Street Styling Accessories for Indian Cars",
    start_url: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#090B0E",
    theme_color: "#090B0E",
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
