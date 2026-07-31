import type {
  ArtworkStatus,
  ImageStorageProvider,
  OrderStatus,
  PaymentStatus,
  RegionKind,
} from "@/db/schema";

export interface StudioCategory {
  id: string;
  slug: string;
  name: string;
  description: string | null;
}

export interface StudioTag {
  id: string;
  slug: string;
  name: string;
}

export interface StudioRegion {
  id: string;
  code: string;
  name: string;
  kind: RegionKind;
  currency: string;
}

export interface StudioArtworkListItem {
  id: string;
  slug: string;
  title: string;
  status: ArtworkStatus;
  isPublished: boolean;
  isFeatured: boolean;
  categoryName: string;
  thumbnailUrl: string | null;
  createdAt: string;
}

export interface StudioArtworkImage {
  id: string;
  storageProvider: ImageStorageProvider;
  storagePath: string;
  publicUrl: string | null;
  alt: string;
  position: number;
}

export interface StudioArtworkPrice {
  regionId: string;
  amountMinor: number;
  currency: string;
}

export interface StudioArtworkDetail {
  id: string;
  slug: string;
  title: string;
  description: string;
  story: string;
  medium: string;
  dimensions: string;
  year: number | null;
  categoryId: string;
  status: ArtworkStatus;
  isPublished: boolean;
  isFeatured: boolean;
  reservedUntil: string | null;
  tagIds: string[];
  images: StudioArtworkImage[];
  prices: StudioArtworkPrice[];
}

export interface StudioTestimonial {
  id: string;
  author: string;
  location: string | null;
  quote: string;
  rating: number | null;
  position: number;
  isPublished: boolean;
}

export interface StudioOrderItem {
  id: string;
  titleSnapshot: string;
  amountMinor: number;
  currency: string;
}

export interface StudioOrderPayment {
  id: string;
  provider: string;
  status: PaymentStatus;
  amountMinor: number;
  amountRefundedMinor: number;
  currency: string;
}

export interface StudioOrder {
  id: string;
  status: OrderStatus;
  currency: string;
  amountTotalMinor: number;
  customerEmail: string | null;
  createdAt: string;
  items: StudioOrderItem[];
  payments: StudioOrderPayment[];
}

export interface DashboardRecentOrder {
  id: string;
  status: OrderStatus;
  currency: string;
  amountTotalMinor: number;
  customerEmail: string | null;
  createdAt: string;
  itemTitles: string[];
}

export interface DashboardStats {
  artworksByStatus: Record<ArtworkStatus, number>;
  totalArtworks: number;
  publishedArtworks: number;
  ordersByStatus: Record<OrderStatus, number>;
  totalOrders: number;
  publishedTestimonials: number;
  recentOrders: DashboardRecentOrder[];
}
