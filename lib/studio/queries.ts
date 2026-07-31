import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { artworkStatus, orderStatus } from "@/db/schema";
import type {
  ArtworkStatus,
  ImageStorageProvider,
  OrderStatus,
  PaymentStatus,
  RegionKind,
} from "@/db/schema";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { resolveImageUrl } from "@/lib/images/resolve";
import type {
  DashboardStats,
  StudioArtworkDetail,
  StudioArtworkListItem,
  StudioCategory,
  StudioOrder,
  StudioRegion,
  StudioTag,
  StudioTestimonial,
} from "@/lib/studio/types";

/**
 * Studio reads. Every function assumes the caller has already run
 * requireAdmin() — these are plain, uncached reads through the admin's own
 * RLS-scoped session, always fresh (Studio has no use for Cache Components).
 */

async function countRows(
  supabase: SupabaseClient,
  table: string,
  filters: Record<string, string | boolean> = {},
): Promise<number> {
  let query = supabase.from(table).select("id", { count: "exact", head: true });
  for (const [column, value] of Object.entries(filters)) {
    query = query.eq(column, value);
  }
  const { count, error } = await query;
  if (error) throw new Error(`countRows(${table}) failed: ${error.message}`);
  return count ?? 0;
}

interface RecentOrderRow {
  id: string;
  status: OrderStatus;
  currency: string;
  amount_total_minor: number;
  customer_email: string | null;
  created_at: string;
  order_items: { title_snapshot: string }[];
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const supabase = await createSupabaseServerClient();

  const [
    artworkCountPairs,
    orderCountPairs,
    publishedArtworks,
    totalArtworks,
    totalOrders,
    publishedTestimonials,
    recentOrdersRes,
  ] = await Promise.all([
    Promise.all(
      artworkStatus.enumValues.map(
        async (status) => [status, await countRows(supabase, "artworks", { status })] as const,
      ),
    ),
    Promise.all(
      orderStatus.enumValues.map(
        async (status) => [status, await countRows(supabase, "orders", { status })] as const,
      ),
    ),
    countRows(supabase, "artworks", { is_published: true }),
    countRows(supabase, "artworks"),
    countRows(supabase, "orders"),
    countRows(supabase, "testimonials", { is_published: true }),
    supabase
      .from("orders")
      .select(
        "id, status, currency, amount_total_minor, customer_email, created_at, order_items(title_snapshot)",
      )
      .order("created_at", { ascending: false })
      .limit(8),
  ]);

  if (recentOrdersRes.error) {
    throw new Error(`getDashboardStats failed: ${recentOrdersRes.error.message}`);
  }

  return {
    artworksByStatus: Object.fromEntries(artworkCountPairs) as Record<ArtworkStatus, number>,
    totalArtworks,
    publishedArtworks,
    ordersByStatus: Object.fromEntries(orderCountPairs) as Record<OrderStatus, number>,
    totalOrders,
    publishedTestimonials,
    recentOrders: ((recentOrdersRes.data ?? []) as unknown as RecentOrderRow[]).map((row) => ({
      id: row.id,
      status: row.status,
      currency: row.currency,
      amountTotalMinor: Number(row.amount_total_minor),
      customerEmail: row.customer_email,
      createdAt: row.created_at,
      itemTitles: (row.order_items ?? []).map((item) => item.title_snapshot),
    })),
  };
}

interface ArtworkListRow {
  id: string;
  slug: string;
  title: string;
  status: ArtworkStatus;
  is_published: boolean;
  is_featured: boolean;
  created_at: string;
  categories: { name: string } | { name: string }[] | null;
  artwork_images: {
    storage_provider: ImageStorageProvider;
    storage_path: string;
    public_url: string | null;
    position: number;
  }[];
}

export async function getArtworksListForStudio(): Promise<StudioArtworkListItem[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("artworks")
    .select(
      `id, slug, title, status, is_published, is_featured, created_at,
       categories ( name ),
       artwork_images ( storage_provider, storage_path, public_url, position )`,
    )
    .order("created_at", { ascending: false });
  if (error) throw new Error(`getArtworksListForStudio failed: ${error.message}`);

  return ((data ?? []) as unknown as ArtworkListRow[]).map((row) => {
    const category = Array.isArray(row.categories) ? row.categories[0] : row.categories;
    const thumb = [...(row.artwork_images ?? [])].sort((a, b) => a.position - b.position)[0] ?? null;
    return {
      id: row.id,
      slug: row.slug,
      title: row.title,
      status: row.status,
      isPublished: row.is_published,
      isFeatured: row.is_featured,
      createdAt: row.created_at,
      categoryName: category?.name ?? "—",
      thumbnailUrl: thumb
        ? resolveImageUrl({
            storageProvider: thumb.storage_provider,
            storagePath: thumb.storage_path,
            publicUrl: thumb.public_url,
          })
        : null,
    };
  });
}

interface ArtworkDetailRow {
  id: string;
  slug: string;
  title: string;
  description: string;
  story: string;
  medium: string;
  dimensions: string;
  year: number | null;
  category_id: string;
  status: ArtworkStatus;
  is_published: boolean;
  is_featured: boolean;
  reserved_until: string | null;
  artwork_tags: { tag_id: string }[];
  artwork_images: {
    id: string;
    storage_provider: ImageStorageProvider;
    storage_path: string;
    public_url: string | null;
    alt: string;
    position: number;
  }[];
  artwork_prices: { region_id: string; amount_minor: number; currency: string }[];
}

export async function getArtworkForStudio(id: string): Promise<StudioArtworkDetail | null> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("artworks")
    .select(
      `id, slug, title, description, story, medium, dimensions, year, category_id, status,
       is_published, is_featured, reserved_until,
       artwork_tags ( tag_id ),
       artwork_images ( id, storage_provider, storage_path, public_url, alt, position ),
       artwork_prices ( region_id, amount_minor, currency )`,
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`getArtworkForStudio failed: ${error.message}`);
  if (!data) return null;

  const row = data as unknown as ArtworkDetailRow;
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    story: row.story,
    medium: row.medium,
    dimensions: row.dimensions,
    year: row.year,
    categoryId: row.category_id,
    status: row.status,
    isPublished: row.is_published,
    isFeatured: row.is_featured,
    reservedUntil: row.reserved_until,
    tagIds: (row.artwork_tags ?? []).map((t) => t.tag_id),
    images: [...(row.artwork_images ?? [])]
      .sort((a, b) => a.position - b.position)
      .map((img) => ({
        id: img.id,
        storageProvider: img.storage_provider,
        storagePath: img.storage_path,
        publicUrl: img.public_url,
        alt: img.alt,
        position: img.position,
      })),
    prices: (row.artwork_prices ?? []).map((p) => ({
      regionId: p.region_id,
      amountMinor: Number(p.amount_minor),
      currency: p.currency,
    })),
  };
}

export async function getCategoriesForStudio(): Promise<StudioCategory[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id, slug, name, description")
    .order("name");
  if (error) throw new Error(`getCategoriesForStudio failed: ${error.message}`);
  return data ?? [];
}

export async function getTagsForStudio(): Promise<StudioTag[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("tags").select("id, slug, name").order("name");
  if (error) throw new Error(`getTagsForStudio failed: ${error.message}`);
  return data ?? [];
}

const REGION_KIND_RANK: Record<RegionKind, number> = { world: 0, zone: 1, country: 2 };

export async function getRegionsForStudio(): Promise<StudioRegion[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("regions")
    .select("id, code, name, kind, currency")
    .order("name");
  if (error) throw new Error(`getRegionsForStudio failed: ${error.message}`);
  return [...(data ?? [])].sort(
    (a, b) => REGION_KIND_RANK[a.kind as RegionKind] - REGION_KIND_RANK[b.kind as RegionKind] || a.name.localeCompare(b.name),
  );
}

export async function getTestimonialsForStudio(): Promise<StudioTestimonial[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("testimonials")
    .select("id, author, location, quote, rating, position, is_published")
    .order("position");
  if (error) throw new Error(`getTestimonialsForStudio failed: ${error.message}`);
  return (data ?? []).map((row) => ({
    id: row.id,
    author: row.author,
    location: row.location,
    quote: row.quote,
    rating: row.rating,
    position: row.position,
    isPublished: row.is_published,
  }));
}

interface OrderRow {
  id: string;
  status: OrderStatus;
  currency: string;
  amount_total_minor: number;
  customer_email: string | null;
  created_at: string;
  order_items: { id: string; title_snapshot: string; amount_minor: number; currency: string }[];
  payments: {
    id: string;
    provider: string;
    status: PaymentStatus;
    amount_minor: number;
    amount_refunded_minor: number;
    currency: string;
  }[];
}

export async function getOrdersForStudio(): Promise<StudioOrder[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("orders")
    .select(
      `id, status, currency, amount_total_minor, customer_email, created_at,
       order_items ( id, title_snapshot, amount_minor, currency ),
       payments ( id, provider, status, amount_minor, amount_refunded_minor, currency )`,
    )
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw new Error(`getOrdersForStudio failed: ${error.message}`);

  return ((data ?? []) as unknown as OrderRow[]).map((row) => ({
    id: row.id,
    status: row.status,
    currency: row.currency,
    amountTotalMinor: Number(row.amount_total_minor),
    customerEmail: row.customer_email,
    createdAt: row.created_at,
    items: (row.order_items ?? []).map((item) => ({
      id: item.id,
      titleSnapshot: item.title_snapshot,
      amountMinor: Number(item.amount_minor),
      currency: item.currency,
    })),
    payments: (row.payments ?? []).map((payment) => ({
      id: payment.id,
      provider: payment.provider,
      status: payment.status,
      amountMinor: Number(payment.amount_minor),
      amountRefundedMinor: Number(payment.amount_refunded_minor),
      currency: payment.currency,
    })),
  }));
}
