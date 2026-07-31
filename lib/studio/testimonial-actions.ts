"use server";

import { updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { testimonialFieldsSchema } from "@/lib/studio/validation";
import { friendlyDbError } from "@/lib/studio/db-errors";

export interface TestimonialActionState {
  error?: string;
  success?: boolean;
}

function parseTestimonialForm(formData: FormData) {
  const rawRating = formData.get("rating");
  return testimonialFieldsSchema.safeParse({
    author: formData.get("author"),
    location: formData.get("location") ?? "",
    quote: formData.get("quote"),
    rating: rawRating && String(rawRating).trim() !== "" ? Number(rawRating) : null,
    position: formData.get("position") ?? 0,
    isPublished: formData.get("isPublished") === "on",
  });
}

export async function createTestimonialAction(
  _prevState: TestimonialActionState,
  formData: FormData,
): Promise<TestimonialActionState> {
  await requireAdmin();

  const parsed = parseTestimonialForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form and try again." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("testimonials").insert({
    author: parsed.data.author,
    location: parsed.data.location || null,
    quote: parsed.data.quote,
    rating: parsed.data.rating,
    position: parsed.data.position,
    is_published: parsed.data.isPublished,
  });
  if (error) return { error: friendlyDbError(error, {}) };

  updateTag("testimonials");
  return { success: true };
}

export async function updateTestimonialAction(
  _prevState: TestimonialActionState,
  formData: FormData,
): Promise<TestimonialActionState> {
  await requireAdmin();

  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "Missing testimonial id." };

  const parsed = parseTestimonialForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form and try again." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("testimonials")
    .update({
      author: parsed.data.author,
      location: parsed.data.location || null,
      quote: parsed.data.quote,
      rating: parsed.data.rating,
      position: parsed.data.position,
      is_published: parsed.data.isPublished,
    })
    .eq("id", id);
  if (error) return { error: friendlyDbError(error, {}) };

  updateTag("testimonials");
  return { success: true };
}

export async function deleteTestimonialAction(id: string): Promise<{ error?: string }> {
  await requireAdmin();
  if (!id) return { error: "Missing testimonial id." };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("testimonials").delete().eq("id", id);
  if (error) return { error: friendlyDbError(error, {}) };

  updateTag("testimonials");
  return {};
}
