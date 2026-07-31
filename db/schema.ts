/**
 * Sacred Circles of the Soul — database schema.
 *
 * Domain note: every artwork is a ONE-OF-A-KIND original. It sells exactly
 * once, so the artwork row itself carries the availability state
 * ('available' -> 'reserved' -> 'sold') and all checkout concurrency is
 * resolved by row-level locks on `artworks` inside the SECURITY DEFINER
 * functions that live in the custom SQL migration.
 *
 * What is NOT modelled here (it lives in ./drizzle/0001_functions_triggers.sql
 * and friends, because Drizzle has no representation for it):
 *   - the profiles.id -> auth.users(id) foreign key
 *   - the set_updated_at() trigger that maintains every updated_at column
 *   - the tsvector refresh functions/triggers
 *   - the checkout/payment functions, RLS policies and storage bucket
 */

import {
  bigint,
  boolean,
  check,
  customType,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  type AnyPgColumn,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

/* -------------------------------------------------------------------------- */
/* Custom types                                                               */
/* -------------------------------------------------------------------------- */

/** Postgres `tsvector`. Maintained entirely by DB triggers; read-only here. */
export const tsvector = customType<{ data: string }>({
  dataType: () => 'tsvector',
});

/* -------------------------------------------------------------------------- */
/* Enums                                                                      */
/* -------------------------------------------------------------------------- */

export const artworkStatus = pgEnum('artwork_status', [
  'available',
  'reserved',
  'sold',
]);

export const regionKind = pgEnum('region_kind', ['country', 'zone', 'world']);

export const orderStatus = pgEnum('order_status', [
  'pending',
  'paid',
  'failed',
  'expired',
  'refunded',
  'requires_attention',
]);

export const paymentStatus = pgEnum('payment_status', [
  'pending',
  'processing',
  'succeeded',
  'failed',
  'expired',
  'partially_refunded',
  'refunded',
  'requires_attention',
]);

export const refundStatus = pgEnum('refund_status', [
  'pending',
  'succeeded',
  'failed',
]);

export const paymentProvider = pgEnum('payment_provider', ['stripe']);

export const userRole = pgEnum('user_role', ['admin', 'customer']);

export const imageStorageProvider = pgEnum('image_storage_provider', [
  'supabase',
  's3',
]);

/* -------------------------------------------------------------------------- */
/* Identity                                                                   */
/* -------------------------------------------------------------------------- */

/**
 * Application profile mirrored from auth.users by the handle_new_user()
 * trigger. The `id -> auth.users(id) on delete cascade` foreign key is added
 * in the custom SQL migration, since Drizzle does not model the auth schema.
 */
export const profiles = pgTable('profiles', {
  id: uuid('id').primaryKey(),
  email: text('email').notNull().unique(),
  role: userRole('role').notNull().default('customer'),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/* -------------------------------------------------------------------------- */
/* Taxonomy                                                                   */
/* -------------------------------------------------------------------------- */

export const categories = pgTable('categories', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull().unique(),
  description: text('description'),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const tags = pgTable('tags', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull().unique(),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/* -------------------------------------------------------------------------- */
/* Artworks                                                                   */
/* -------------------------------------------------------------------------- */

export const artworks = pgTable(
  'artworks',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: text('slug').notNull().unique(),
    title: text('title').notNull(),
    description: text('description').notNull().default(''),
    story: text('story').notNull().default(''),
    medium: text('medium').notNull().default(''),
    dimensions: text('dimensions').notNull().default(''),
    year: integer('year'),
    categoryId: uuid('category_id')
      .notNull()
      .references(() => categories.id, { onDelete: 'restrict' }),
    status: artworkStatus('status').notNull().default('available'),
    /**
     * Soft reservation deadline. A reservation whose deadline has passed is
     * treated as released (see release_expired_reservations()).
     */
    reservedUntil: timestamp('reserved_until', { withTimezone: true }),
    /**
     * Order that holds the active reservation. Prevents an expired checkout's
     * release from freeing a newer checkout's reservation. Lazy reference
     * because `orders` is declared further down this file.
     */
    reservedByOrderId: uuid('reserved_by_order_id').references(
      (): AnyPgColumn => orders.id,
      { onDelete: 'set null' },
    ),
    isPublished: boolean('is_published').notNull().default(false),
    isFeatured: boolean('is_featured').notNull().default(false),
    searchVector: tsvector('search_vector'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('artworks_search_vector_idx').using('gin', table.searchVector),
    index('artworks_category_id_idx').on(table.categoryId),
    index('artworks_status_idx').on(table.status),
    index('artworks_is_published_idx').on(table.isPublished),
    // Supports the lazy reservation sweeper.
    index('artworks_reserved_until_idx')
      .on(table.reservedUntil)
      .where(sql`status = 'reserved'`),
  ],
);

export const artworkImages = pgTable(
  'artwork_images',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    artworkId: uuid('artwork_id')
      .notNull()
      .references(() => artworks.id, { onDelete: 'cascade' }),
    storageProvider: imageStorageProvider('storage_provider')
      .notNull()
      .default('supabase'),
    storagePath: text('storage_path').notNull(),
    publicUrl: text('public_url'),
    alt: text('alt').notNull().default(''),
    position: integer('position').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('artwork_images_artwork_id_idx').on(table.artworkId, table.position),
  ],
);

export const artworkTags = pgTable(
  'artwork_tags',
  {
    artworkId: uuid('artwork_id')
      .notNull()
      .references(() => artworks.id, { onDelete: 'cascade' }),
    tagId: uuid('tag_id')
      .notNull()
      .references(() => tags.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({
      name: 'artwork_tags_pkey',
      columns: [table.artworkId, table.tagId],
    }),
    index('artwork_tags_tag_id_idx').on(table.tagId),
  ],
);

/* -------------------------------------------------------------------------- */
/* Pricing / regions                                                          */
/* -------------------------------------------------------------------------- */

export const regions = pgTable(
  'regions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    code: text('code').notNull().unique(),
    name: text('name').notNull(),
    kind: regionKind('kind').notNull(),
    /** Default display/charge currency, ISO 4217 lowercase (e.g. 'usd'). */
    currency: text('currency').notNull(),
    parentId: uuid('parent_id').references((): AnyPgColumn => regions.id, {
      onDelete: 'set null',
    }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index('regions_parent_id_idx').on(table.parentId)],
);

export const artworkPrices = pgTable(
  'artwork_prices',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    artworkId: uuid('artwork_id')
      .notNull()
      .references(() => artworks.id, { onDelete: 'cascade' }),
    regionId: uuid('region_id')
      .notNull()
      .references(() => regions.id, { onDelete: 'cascade' }),
    currency: text('currency').notNull(),
    amountMinor: bigint('amount_minor', { mode: 'number' }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique('artwork_prices_artwork_id_region_id_key').on(
      table.artworkId,
      table.regionId,
    ),
    index('artwork_prices_region_id_idx').on(table.regionId),
    check('artwork_prices_amount_minor_check', sql`amount_minor >= 0`),
  ],
);

/* -------------------------------------------------------------------------- */
/* Commerce                                                                   */
/* -------------------------------------------------------------------------- */

export const orders = pgTable(
  'orders',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    status: orderStatus('status').notNull().default('pending'),
    currency: text('currency').notNull(),
    amountTotalMinor: bigint('amount_total_minor', { mode: 'number' })
      .notNull()
      .default(0),
    customerEmail: text('customer_email'),
    shippingAddress: jsonb('shipping_address'),
    regionCode: text('region_code'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('orders_status_idx').on(table.status),
    index('orders_created_at_idx').on(table.createdAt.desc()),
    check('orders_amount_total_minor_check', sql`amount_total_minor >= 0`),
  ],
);

export const orderItems = pgTable(
  'order_items',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    artworkId: uuid('artwork_id')
      .notNull()
      .references(() => artworks.id, { onDelete: 'restrict' }),
    titleSnapshot: text('title_snapshot').notNull(),
    amountMinor: bigint('amount_minor', { mode: 'number' }).notNull(),
    currency: text('currency').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('order_items_order_id_idx').on(table.orderId),
    index('order_items_artwork_id_idx').on(table.artworkId),
    check('order_items_amount_minor_check', sql`amount_minor >= 0`),
  ],
);

export const payments = pgTable(
  'payments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'restrict' }),
    provider: paymentProvider('provider').notNull(),
    providerCheckoutId: text('provider_checkout_id'),
    providerPaymentId: text('provider_payment_id'),
    status: paymentStatus('status').notNull().default('pending'),
    currency: text('currency').notNull(),
    amountMinor: bigint('amount_minor', { mode: 'number' }).notNull(),
    amountRefundedMinor: bigint('amount_refunded_minor', { mode: 'number' })
      .notNull()
      .default(0),
    rawProviderData: jsonb('raw_provider_data'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('payments_order_id_idx').on(table.orderId),
    index('payments_status_idx').on(table.status),
    // Partial unique indexes: a provider id is unique when present, but many
    // rows legitimately have NULL provider ids while a checkout is being made.
    uniqueIndex('payments_provider_payment_id_key')
      .on(table.provider, table.providerPaymentId)
      .where(sql`provider_payment_id is not null`),
    uniqueIndex('payments_provider_checkout_id_key')
      .on(table.provider, table.providerCheckoutId)
      .where(sql`provider_checkout_id is not null`),
    check('payments_amount_minor_check', sql`amount_minor >= 0`),
    check(
      'payments_amount_refunded_minor_check',
      sql`amount_refunded_minor >= 0`,
    ),
  ],
);

export const refunds = pgTable(
  'refunds',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    paymentId: uuid('payment_id')
      .notNull()
      .references(() => payments.id, { onDelete: 'restrict' }),
    provider: paymentProvider('provider').notNull(),
    providerRefundId: text('provider_refund_id').notNull(),
    amountMinor: bigint('amount_minor', { mode: 'number' }).notNull(),
    currency: text('currency').notNull(),
    status: refundStatus('status').notNull().default('pending'),
    reason: text('reason'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique('refunds_provider_provider_refund_id_key').on(
      table.provider,
      table.providerRefundId,
    ),
    index('refunds_payment_id_idx').on(table.paymentId),
    check('refunds_amount_minor_check', sql`amount_minor >= 0`),
  ],
);

export const paymentWebhookEvents = pgTable(
  'payment_webhook_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    provider: paymentProvider('provider').notNull(),
    providerEventId: text('provider_event_id').notNull(),
    type: text('type').notNull(),
    payload: jsonb('payload'),
    processedAt: timestamp('processed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique('payment_webhook_events_provider_provider_event_id_key').on(
      table.provider,
      table.providerEventId,
    ),
    index('payment_webhook_events_processed_at_idx').on(table.processedAt),
  ],
);

/* -------------------------------------------------------------------------- */
/* Marketing                                                                  */
/* -------------------------------------------------------------------------- */

export const testimonials = pgTable(
  'testimonials',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    author: text('author').notNull(),
    location: text('location'),
    quote: text('quote').notNull(),
    rating: integer('rating'),
    position: integer('position').notNull().default(0),
    isPublished: boolean('is_published').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('testimonials_position_idx').on(table.position),
    check('testimonials_rating_check', sql`rating between 1 and 5`),
  ],
);

/* -------------------------------------------------------------------------- */
/* Inferred types                                                             */
/* -------------------------------------------------------------------------- */

export type Profile = typeof profiles.$inferSelect;
export type NewProfile = typeof profiles.$inferInsert;

export type Category = typeof categories.$inferSelect;
export type NewCategory = typeof categories.$inferInsert;

export type Tag = typeof tags.$inferSelect;
export type NewTag = typeof tags.$inferInsert;

export type Artwork = typeof artworks.$inferSelect;
export type NewArtwork = typeof artworks.$inferInsert;

export type ArtworkImage = typeof artworkImages.$inferSelect;
export type NewArtworkImage = typeof artworkImages.$inferInsert;

export type ArtworkTag = typeof artworkTags.$inferSelect;
export type NewArtworkTag = typeof artworkTags.$inferInsert;

export type Region = typeof regions.$inferSelect;
export type NewRegion = typeof regions.$inferInsert;

export type ArtworkPrice = typeof artworkPrices.$inferSelect;
export type NewArtworkPrice = typeof artworkPrices.$inferInsert;

export type Order = typeof orders.$inferSelect;
export type NewOrder = typeof orders.$inferInsert;

export type OrderItem = typeof orderItems.$inferSelect;
export type NewOrderItem = typeof orderItems.$inferInsert;

export type Payment = typeof payments.$inferSelect;
export type NewPayment = typeof payments.$inferInsert;

export type Refund = typeof refunds.$inferSelect;
export type NewRefund = typeof refunds.$inferInsert;

export type PaymentWebhookEvent = typeof paymentWebhookEvents.$inferSelect;
export type NewPaymentWebhookEvent = typeof paymentWebhookEvents.$inferInsert;

export type Testimonial = typeof testimonials.$inferSelect;
export type NewTestimonial = typeof testimonials.$inferInsert;

/* -------------------------------------------------------------------------- */
/* Enum value types                                                           */
/* -------------------------------------------------------------------------- */

export type ArtworkStatus = (typeof artworkStatus.enumValues)[number];
export type RegionKind = (typeof regionKind.enumValues)[number];
export type OrderStatus = (typeof orderStatus.enumValues)[number];
export type PaymentStatus = (typeof paymentStatus.enumValues)[number];
export type RefundStatus = (typeof refundStatus.enumValues)[number];
export type PaymentProvider = (typeof paymentProvider.enumValues)[number];
export type UserRole = (typeof userRole.enumValues)[number];
export type ImageStorageProvider =
  (typeof imageStorageProvider.enumValues)[number];
