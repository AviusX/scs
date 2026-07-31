import type { ArtworkImageRef } from "@/lib/data/types";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const BUCKET = "artwork-images";

/**
 * Single place where image URLs are built. Supabase Storage today;
 * adding S3 later only requires handling the 's3' provider here.
 */
export function resolveImageUrl(image: ArtworkImageRef | null): string | null {
  if (!image) return null;
  if (image.publicUrl) return image.publicUrl;
  switch (image.storageProvider) {
    case "supabase":
      return `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${image.storagePath}`;
    case "s3":
      // S3 rows are expected to carry a public_url; storage_path alone is not resolvable yet.
      return null;
  }
}
