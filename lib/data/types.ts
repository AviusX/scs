export type ArtworkStatus = "available" | "reserved" | "sold";
export type ImageStorageProvider = "supabase" | "s3";

export interface ArtworkImageRef {
  storageProvider: ImageStorageProvider;
  storagePath: string;
  publicUrl: string | null;
  alt?: string;
}

export interface ResolvedPrice {
  currency: string;
  amountMinor: number;
  regionCode: string;
}

/** Shape returned by the search_artworks DB function, one row per artwork. */
export interface ArtworkListItem {
  id: string;
  slug: string;
  title: string;
  status: ArtworkStatus;
  isFeatured: boolean;
  categoryName: string;
  categorySlug: string;
  price: ResolvedPrice | null;
  image: ArtworkImageRef | null;
  createdAt: string;
}

export interface ArtworkDetail {
  id: string;
  slug: string;
  title: string;
  description: string;
  story: string;
  medium: string;
  dimensions: string;
  year: number | null;
  status: ArtworkStatus;
  categoryName: string;
  categorySlug: string;
  tags: { slug: string; name: string }[];
  images: ArtworkImageRef[];
  price: ResolvedPrice | null;
}

export interface Testimonial {
  id: string;
  author: string;
  location: string | null;
  quote: string;
  rating: number | null;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string | null;
}
