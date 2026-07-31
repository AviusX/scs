import { z } from "zod";
import { artworkStatus } from "@/db/schema";

const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const SLUG_MESSAGE = "Use lowercase letters, numbers and hyphens only.";

/** Only 'available'/'sold' are admin-settable — 'reserved' is machine-managed. */
export const editableArtworkStatuses = artworkStatus.enumValues.filter(
  (status) => status !== "reserved",
) as ["available", "sold"];

export const artworkFieldsSchema = z.object({
  title: z.string().trim().min(1, "Title is required.").max(200),
  slug: z
    .string()
    .trim()
    .min(1, "Slug is required.")
    .max(96)
    .regex(SLUG_RE, SLUG_MESSAGE),
  description: z.string().trim().max(4000).default(""),
  story: z.string().trim().max(8000).default(""),
  medium: z.string().trim().max(200).default(""),
  dimensions: z.string().trim().max(200).default(""),
  year: z.coerce.number().int().min(1000).max(2999).nullable().default(null),
  categoryId: z.string().uuid("Please choose a category."),
  status: z.enum(editableArtworkStatuses).optional(),
  isPublished: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
});

export const tagIdsSchema = z.array(z.string().uuid());

export const priceEntrySchema = z.object({
  regionId: z.string().uuid(),
  amountMajor: z.number().nonnegative().nullable(),
});
export const priceEntriesSchema = z.array(priceEntrySchema);

export const categoryFieldsSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(120),
  slug: z.string().trim().min(1, "Slug is required.").max(120).regex(SLUG_RE, SLUG_MESSAGE),
  description: z.string().trim().max(2000).default(""),
});

export const tagFieldsSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(120),
  slug: z.string().trim().min(1, "Slug is required.").max(120).regex(SLUG_RE, SLUG_MESSAGE),
});

export const testimonialFieldsSchema = z.object({
  author: z.string().trim().min(1, "Author is required.").max(200),
  location: z.string().trim().max(200).default(""),
  quote: z.string().trim().min(1, "Quote is required.").max(2000),
  rating: z.coerce.number().int().min(1).max(5).nullable().default(null),
  position: z.coerce.number().int().default(0),
  isPublished: z.boolean().default(false),
});
