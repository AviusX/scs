import type { MetadataRoute } from "next";
import { defaultTheme } from "@/lib/theme/themes";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Sacred Circles of the Soul",
    short_name: "Sacred Circles",
    description:
      "Original mandala paintings by Ruby Bhatnagar “Roohi Ek Ardaas” — sacred geometry originals available to collect.",
    start_url: "/",
    display: "standalone",
    background_color: defaultTheme.colors.background,
    theme_color: defaultTheme.colors.primary,
    categories: ["art", "shopping", "lifestyle"],
    icons: [
      { src: "/icon.svg", type: "image/svg+xml", sizes: "any" },
      { src: "/icon-192.png", type: "image/png", sizes: "192x192" },
      { src: "/icon-512.png", type: "image/png", sizes: "512x512" },
      {
        src: "/icon-maskable-512.png",
        type: "image/png",
        sizes: "512x512",
        purpose: "maskable",
      },
    ],
  };
}
