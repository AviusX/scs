import type { MetadataRoute } from "next";
import { searchArtworks } from "@/lib/data/public";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: siteUrl, changeFrequency: "weekly", priority: 1 },
    { url: `${siteUrl}/gallery`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${siteUrl}/about`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${siteUrl}/mandala-art`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${siteUrl}/testimonials`, changeFrequency: "monthly", priority: 0.5 },
  ];

  let artworkRoutes: MetadataRoute.Sitemap = [];
  try {
    const artworks = await searchArtworks();
    artworkRoutes = artworks.map((artwork) => ({
      url: `${siteUrl}/gallery/${artwork.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    }));
  } catch {
    // Catalogue unavailable at build time — ship the static routes.
  }

  return [...staticRoutes, ...artworkRoutes];
}
