import type { MetadataRoute } from "next";

// Served by Next.js at /manifest.webmanifest and linked automatically in <head>.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Wildwoodrose",
    short_name: "Wildwoodrose",
    description: "Wildwoodrose family dashboard",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#050505",
    theme_color: "#050505",
    // Placeholder icons (cyan square on black). Replace the PNGs in /public with a real logo
    // at the same sizes and file names.
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
