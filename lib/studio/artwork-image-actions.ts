"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { friendlyDbError } from "@/lib/studio/db-errors";
import type { StudioArtworkImage } from "@/lib/studio/types";

const BUCKET = "artwork-images";

export interface AddArtworkImageInput {
  artworkId: string;
  storagePath: string;
  publicUrl: string | null;
  alt?: string;
}

export interface ArtworkImageActionResult {
  error?: string;
  image?: StudioArtworkImage;
}

async function getArtworkSlug(supabase: SupabaseClient, artworkId: string): Promise<string | null> {
  const { data } = await supabase.from("artworks").select("slug").eq("id", artworkId).maybeSingle();
  return data?.slug ?? null;
}

function invalidateArtworkTags(slug: string | null) {
  updateTag("artworks");
  if (slug) updateTag(`artwork:${slug}`);
}

/**
 * The file itself is uploaded straight from the browser (see
 * ArtworkImageManager) to stay well under the Server Action body size limit
 * — this action only persists the resulting storage path as a DB row.
 */
export async function addArtworkImageAction(
  input: AddArtworkImageInput,
): Promise<ArtworkImageActionResult> {
  await requireAdmin();
  if (!input.artworkId || !input.storagePath) return { error: "Missing image details." };

  const supabase = await createSupabaseServerClient();

  const { count } = await supabase
    .from("artwork_images")
    .select("id", { count: "exact", head: true })
    .eq("artwork_id", input.artworkId);

  const { data, error } = await supabase
    .from("artwork_images")
    .insert({
      artwork_id: input.artworkId,
      storage_provider: "supabase",
      storage_path: input.storagePath,
      public_url: input.publicUrl,
      alt: input.alt ?? "",
      position: count ?? 0,
    })
    .select("id, storage_provider, storage_path, public_url, alt, position")
    .single();
  if (error) return { error: friendlyDbError(error, {}) };

  invalidateArtworkTags(await getArtworkSlug(supabase, input.artworkId));

  return {
    image: {
      id: data.id,
      storageProvider: data.storage_provider,
      storagePath: data.storage_path,
      publicUrl: data.public_url,
      alt: data.alt,
      position: data.position,
    },
  };
}

export async function updateArtworkImageAltAction(
  id: string,
  alt: string,
): Promise<{ error?: string }> {
  await requireAdmin();
  if (!id) return { error: "Missing image id." };

  const supabase = await createSupabaseServerClient();
  const { data: image, error: fetchError } = await supabase
    .from("artwork_images")
    .select("artwork_id")
    .eq("id", id)
    .maybeSingle();
  if (fetchError || !image) return { error: "This image could not be found." };

  const { error } = await supabase.from("artwork_images").update({ alt }).eq("id", id);
  if (error) return { error: friendlyDbError(error, {}) };

  invalidateArtworkTags(await getArtworkSlug(supabase, image.artwork_id));
  return {};
}

export async function reorderArtworkImagesAction(
  artworkId: string,
  orderedIds: string[],
): Promise<{ error?: string }> {
  await requireAdmin();
  if (!artworkId || orderedIds.length === 0) return {};

  const supabase = await createSupabaseServerClient();
  const results = await Promise.all(
    orderedIds.map((imageId, index) =>
      supabase.from("artwork_images").update({ position: index }).eq("id", imageId).eq("artwork_id", artworkId),
    ),
  );
  const failed = results.find((r) => r.error);
  if (failed?.error) return { error: friendlyDbError(failed.error, {}) };

  invalidateArtworkTags(await getArtworkSlug(supabase, artworkId));
  return {};
}

export async function deleteArtworkImageAction(id: string): Promise<{ error?: string }> {
  await requireAdmin();
  if (!id) return { error: "Missing image id." };

  const supabase = await createSupabaseServerClient();
  const { data: image, error: fetchError } = await supabase
    .from("artwork_images")
    .select("artwork_id, storage_path")
    .eq("id", id)
    .maybeSingle();
  if (fetchError || !image) return { error: "This image could not be found." };

  const { error } = await supabase.from("artwork_images").delete().eq("id", id);
  if (error) return { error: friendlyDbError(error, {}) };

  const { error: storageError } = await supabase.storage.from(BUCKET).remove([image.storage_path]);
  if (storageError) {
    console.error("deleteArtworkImageAction: failed to remove storage object", storageError);
  }

  invalidateArtworkTags(await getArtworkSlug(supabase, image.artwork_id));
  return {};
}
