"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { artworkFieldsSchema, priceEntriesSchema, tagIdsSchema } from "@/lib/studio/validation";
import { slugify } from "@/lib/studio/slug";
import { friendlyDbError } from "@/lib/studio/db-errors";
import { toMinorUnits } from "@/lib/pricing/format";

export interface ArtworkActionState {
  error?: string;
  success?: boolean;
}

function parseJsonArray<T>(raw: FormDataEntryValue | null, fallback: T[]): T[] {
  if (typeof raw !== "string" || raw.trim() === "") return fallback;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
}

export async function upsertArtworkAction(
  _prevState: ArtworkActionState,
  formData: FormData,
): Promise<ArtworkActionState> {
  await requireAdmin();

  const id = String(formData.get("id") ?? "").trim() || null;
  const isReserved = formData.get("currentStatus") === "reserved";
  const rawSlug = String(formData.get("slug") ?? "").trim();
  const rawTitle = String(formData.get("title") ?? "");
  const yearRaw = formData.get("year");

  const parsed = artworkFieldsSchema.safeParse({
    title: rawTitle,
    slug: rawSlug || slugify(rawTitle),
    description: formData.get("description") ?? "",
    story: formData.get("story") ?? "",
    medium: formData.get("medium") ?? "",
    dimensions: formData.get("dimensions") ?? "",
    year: yearRaw && String(yearRaw).trim() !== "" ? Number(yearRaw) : null,
    categoryId: formData.get("categoryId"),
    status: isReserved ? undefined : formData.get("status") || undefined,
    isPublished: formData.get("isPublished") === "on",
    isFeatured: formData.get("isFeatured") === "on",
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form and try again." };
  }

  const tagIdsResult = tagIdsSchema.safeParse(parseJsonArray<string>(formData.get("tagIds"), []));
  const pricesResult = priceEntriesSchema.safeParse(
    parseJsonArray<{ regionId: string; amountMajor: number | null }>(formData.get("prices"), []),
  );
  if (!tagIdsResult.success || !pricesResult.success) {
    return { error: "Something about the tags or prices looks off. Please refresh and try again." };
  }

  const supabase = await createSupabaseServerClient();

  const artworkPayload: Record<string, unknown> = {
    title: parsed.data.title,
    slug: parsed.data.slug,
    description: parsed.data.description,
    story: parsed.data.story,
    medium: parsed.data.medium,
    dimensions: parsed.data.dimensions,
    year: parsed.data.year,
    category_id: parsed.data.categoryId,
    is_published: parsed.data.isPublished,
    is_featured: parsed.data.isFeatured,
  };
  if (!isReserved && parsed.data.status) {
    artworkPayload.status = parsed.data.status;
  }

  let artworkId = id;
  let previousSlug: string | null = null;

  if (id) {
    const { data: existing, error: existingError } = await supabase
      .from("artworks")
      .select("slug")
      .eq("id", id)
      .maybeSingle();
    if (existingError || !existing) {
      return { error: "This artwork could not be found. It may have been deleted." };
    }
    previousSlug = existing.slug;

    const { error } = await supabase.from("artworks").update(artworkPayload).eq("id", id);
    if (error) {
      return { error: friendlyDbError(error, { conflict: "That slug is already used by another artwork." }) };
    }
  } else {
    const { data: created, error } = await supabase
      .from("artworks")
      .insert(artworkPayload)
      .select("id")
      .single();
    if (error) {
      return { error: friendlyDbError(error, { conflict: "That slug is already used by another artwork." }) };
    }
    artworkId = created.id;
  }

  if (!artworkId) return { error: "Something went wrong saving the artwork." };

  // Tags: delete-all then insert-selected is simplest and correct for a
  // small join table, and keeps this action idempotent on retry.
  const { error: tagDeleteError } = await supabase
    .from("artwork_tags")
    .delete()
    .eq("artwork_id", artworkId);
  if (tagDeleteError) return { error: friendlyDbError(tagDeleteError, {}) };

  if (tagIdsResult.data.length > 0) {
    const { error: tagInsertError } = await supabase
      .from("artwork_tags")
      .insert(tagIdsResult.data.map((tagId) => ({ artwork_id: artworkId, tag_id: tagId })));
    if (tagInsertError) return { error: friendlyDbError(tagInsertError, {}) };
  }

  // Prices: upsert entries with an amount, delete rows that were cleared.
  const cleared = pricesResult.data.filter((p) => p.amountMajor === null);
  const set = pricesResult.data.filter((p) => p.amountMajor !== null);

  if (cleared.length > 0) {
    const { error: clearError } = await supabase
      .from("artwork_prices")
      .delete()
      .eq("artwork_id", artworkId)
      .in("region_id", cleared.map((p) => p.regionId));
    if (clearError) return { error: friendlyDbError(clearError, {}) };
  }

  if (set.length > 0) {
    const { data: regions, error: regionsError } = await supabase
      .from("regions")
      .select("id, currency")
      .in("id", set.map((p) => p.regionId));
    if (regionsError) return { error: friendlyDbError(regionsError, {}) };
    const currencyByRegion = new Map((regions ?? []).map((r) => [r.id, r.currency]));

    const rows = set.map((p) => {
      const currency = currencyByRegion.get(p.regionId) ?? "usd";
      return {
        artwork_id: artworkId,
        region_id: p.regionId,
        currency,
        amount_minor: toMinorUnits(p.amountMajor as number, currency),
      };
    });
    const { error: upsertError } = await supabase
      .from("artwork_prices")
      .upsert(rows, { onConflict: "artwork_id,region_id" });
    if (upsertError) return { error: friendlyDbError(upsertError, {}) };
  }

  updateTag("artworks");
  updateTag(`artwork:${parsed.data.slug}`);
  if (previousSlug && previousSlug !== parsed.data.slug) {
    updateTag(`artwork:${previousSlug}`);
  }

  if (!id) {
    redirect(`/studio/artworks/${artworkId}`);
  }

  return { success: true };
}

export async function deleteArtworkAction(id: string): Promise<{ error?: string }> {
  await requireAdmin();
  if (!id) return { error: "Missing artwork id." };

  const supabase = await createSupabaseServerClient();

  const { data: artwork, error: fetchError } = await supabase
    .from("artworks")
    .select("slug, artwork_images(storage_path)")
    .eq("id", id)
    .maybeSingle();
  if (fetchError) return { error: friendlyDbError(fetchError, {}) };
  if (!artwork) return { error: "This artwork could not be found." };

  const { error } = await supabase.from("artworks").delete().eq("id", id);
  if (error) {
    return {
      error: friendlyDbError(error, {
        restrict: "This artwork is part of a past order and can't be deleted.",
      }),
    };
  }

  const paths = (artwork.artwork_images ?? []).map((img: { storage_path: string }) => img.storage_path);
  if (paths.length > 0) {
    await supabase.storage.from("artwork-images").remove(paths);
  }

  updateTag("artworks");
  updateTag(`artwork:${artwork.slug}`);
  return {};
}
