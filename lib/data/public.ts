import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cacheLife, cacheTag } from "next/cache";
import type {
  ArtworkDetail,
  ArtworkImageRef,
  ArtworkListItem,
  Category,
  ResolvedPrice,
  Testimonial,
} from "@/lib/data/types";

/**
 * Public catalogue reads. Anonymous client (RLS enforces published-only),
 * cached with Cache Components and invalidated by tag from Studio mutations.
 */
function anonClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}

interface SearchRow {
  id: string;
  slug: string;
  title: string;
  status: ArtworkListItem["status"];
  is_featured: boolean;
  category_name: string;
  category_slug: string;
  currency: string | null;
  amount_minor: number | null;
  price_region_code: string | null;
  image_storage_path: string | null;
  image_storage_provider: ArtworkImageRef["storageProvider"] | null;
  image_public_url: string | null;
  rank: number;
  created_at: string;
}

function rowToListItem(row: SearchRow): ArtworkListItem {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    status: row.status,
    isFeatured: row.is_featured,
    categoryName: row.category_name,
    categorySlug: row.category_slug,
    price:
      row.currency && row.amount_minor != null
        ? {
            currency: row.currency,
            amountMinor: Number(row.amount_minor),
            regionCode: row.price_region_code ?? "WORLD",
          }
        : null,
    image: row.image_storage_path
      ? {
          storageProvider: row.image_storage_provider ?? "supabase",
          storagePath: row.image_storage_path,
          publicUrl: row.image_public_url,
          alt: row.title,
        }
      : null,
    createdAt: row.created_at,
  };
}

export interface SearchArtworksParams {
  query?: string;
  categorySlug?: string;
  regionCode?: string;
  minMinor?: number;
  maxMinor?: number;
}

export async function searchArtworks(
  params: SearchArtworksParams = {},
): Promise<ArtworkListItem[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("artworks");

  const supabase = anonClient();
  const { data, error } = await supabase.rpc("search_artworks", {
    p_query: params.query ?? null,
    p_category_slug: params.categorySlug ?? null,
    p_region_code: params.regionCode ?? "WORLD",
    p_min_minor: params.minMinor ?? null,
    p_max_minor: params.maxMinor ?? null,
  });
  if (error) throw new Error(`searchArtworks failed: ${error.message}`);
  return ((data ?? []) as SearchRow[]).map(rowToListItem);
}

export async function getFeaturedArtworks(regionCode = "WORLD"): Promise<ArtworkListItem[]> {
  const all = await searchArtworks({ regionCode });
  const featured = all.filter((a) => a.isFeatured);
  return (featured.length > 0 ? featured : all).slice(0, 6);
}

export async function getArtworkBySlug(
  slug: string,
  regionCode = "WORLD",
): Promise<ArtworkDetail | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("artworks", `artwork:${slug}`);

  const supabase = anonClient();
  const { data, error } = await supabase
    .from("artworks")
    .select(
      `id, slug, title, description, story, medium, dimensions, year, status,
       categories ( name, slug ),
       artwork_images ( storage_provider, storage_path, public_url, alt, position ),
       artwork_tags ( tags ( slug, name ) )`,
    )
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();
  if (error) throw new Error(`getArtworkBySlug failed: ${error.message}`);
  if (!data) return null;

  const { data: priceRows, error: priceError } = await supabase.rpc("resolve_artwork_price", {
    p_artwork_id: data.id,
    p_region_code: regionCode,
  });
  if (priceError) throw new Error(`resolve_artwork_price failed: ${priceError.message}`);
  const priceRow = (priceRows as { currency: string; amount_minor: number; region_code: string }[])?.[0];
  const price: ResolvedPrice | null = priceRow
    ? {
        currency: priceRow.currency,
        amountMinor: Number(priceRow.amount_minor),
        regionCode: priceRow.region_code,
      }
    : null;

  const category = Array.isArray(data.categories) ? data.categories[0] : data.categories;

  return {
    id: data.id,
    slug: data.slug,
    title: data.title,
    description: data.description,
    story: data.story,
    medium: data.medium,
    dimensions: data.dimensions,
    year: data.year,
    status: data.status,
    categoryName: category?.name ?? "",
    categorySlug: category?.slug ?? "",
    tags: (data.artwork_tags ?? [])
      .map((at: { tags: { slug: string; name: string } | { slug: string; name: string }[] | null }) =>
        Array.isArray(at.tags) ? at.tags[0] : at.tags,
      )
      .filter((t): t is { slug: string; name: string } => Boolean(t)),
    images: (data.artwork_images ?? [])
      .sort((a: { position: number }, b: { position: number }) => a.position - b.position)
      .map(
        (img: {
          storage_provider: ArtworkImageRef["storageProvider"];
          storage_path: string;
          public_url: string | null;
          alt: string;
        }): ArtworkImageRef => ({
          storageProvider: img.storage_provider,
          storagePath: img.storage_path,
          publicUrl: img.public_url,
          alt: img.alt || data.title,
        }),
      ),
    price,
  };
}

export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("days");
  cacheTag("categories");

  const supabase = anonClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id, slug, name, description")
    .order("name");
  if (error) throw new Error(`getCategories failed: ${error.message}`);
  return data ?? [];
}

export async function getTestimonials(): Promise<Testimonial[]> {
  "use cache";
  cacheLife("days");
  cacheTag("testimonials");

  const supabase = anonClient();
  const { data, error } = await supabase
    .from("testimonials")
    .select("id, author, location, quote, rating")
    .eq("is_published", true)
    .order("position");
  if (error) throw new Error(`getTestimonials failed: ${error.message}`);
  return data ?? [];
}
