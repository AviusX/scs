-- Custom SQL migration file, put your code below! --

-- Row level security, grants and the artwork-images storage bucket.
-- Executed as a single unit, with no statement-separator markers.

-- =============================================================================
-- Sacred Circles of the Soul — 00003_rls.sql
-- Row level security, grants, and the artwork-images storage bucket.
--
-- Policy shape
-- ------------
--   * anon / authenticated  -> read-only, and only published content.
--   * admins (profiles.role = 'admin') -> full read/write on catalogue content,
--     read-only on the money tables (orders, payments, refunds, webhooks).
--   * service_role          -> bypasses RLS entirely; it is the only writer for
--     orders/payments/refunds, always through the SECURITY DEFINER functions
--     in 00002_functions.sql.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Admin helper
-- SECURITY DEFINER so that the profiles policies can call it without
-- recursing into the RLS policies on profiles itself.
-- -----------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
      from public.profiles p
     where p.id = auth.uid()
       and p.role = 'admin'
  );
$$;

comment on function public.is_admin() is
  'True when the current JWT belongs to a profile with role = ''admin''.';

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated, service_role;

-- =============================================================================
-- Enable RLS everywhere
-- =============================================================================
alter table public.profiles               enable row level security;
alter table public.categories             enable row level security;
alter table public.tags                   enable row level security;
alter table public.artworks               enable row level security;
alter table public.artwork_images         enable row level security;
alter table public.artwork_tags           enable row level security;
alter table public.regions                enable row level security;
alter table public.artwork_prices         enable row level security;
alter table public.orders                 enable row level security;
alter table public.order_items            enable row level security;
alter table public.payments               enable row level security;
alter table public.refunds                enable row level security;
alter table public.payment_webhook_events enable row level security;
alter table public.testimonials           enable row level security;

-- =============================================================================
-- Base grants
-- (RLS still decides row visibility; these are the column/table level grants.)
-- =============================================================================
grant usage on schema public to anon, authenticated;

grant select on
  public.categories,
  public.tags,
  public.artworks,
  public.artwork_images,
  public.artwork_tags,
  public.regions,
  public.artwork_prices,
  public.testimonials
to anon, authenticated;

-- Admin surfaces (rows are still gated by is_admin() policies).
grant select on
  public.profiles,
  public.orders,
  public.order_items,
  public.payments,
  public.refunds,
  public.payment_webhook_events
to authenticated;

grant insert, update, delete on
  public.categories,
  public.tags,
  public.artworks,
  public.artwork_images,
  public.artwork_tags,
  public.regions,
  public.artwork_prices,
  public.testimonials
to authenticated;

-- =============================================================================
-- profiles
-- =============================================================================
drop policy if exists profiles_select_self on public.profiles;
create policy profiles_select_self
  on public.profiles
  for select
  to authenticated
  using (id = auth.uid());

drop policy if exists profiles_select_admin on public.profiles;
create policy profiles_select_admin
  on public.profiles
  for select
  to authenticated
  using (public.is_admin());

-- No client-side writes to profiles: role changes happen with the service role.

-- =============================================================================
-- Catalogue: public read
-- =============================================================================
drop policy if exists categories_select_public on public.categories;
create policy categories_select_public
  on public.categories
  for select
  to anon, authenticated
  using (true);

drop policy if exists tags_select_public on public.tags;
create policy tags_select_public
  on public.tags
  for select
  to anon, authenticated
  using (true);

drop policy if exists artwork_tags_select_public on public.artwork_tags;
create policy artwork_tags_select_public
  on public.artwork_tags
  for select
  to anon, authenticated
  using (true);

drop policy if exists regions_select_public on public.regions;
create policy regions_select_public
  on public.regions
  for select
  to anon, authenticated
  using (true);

drop policy if exists artwork_prices_select_public on public.artwork_prices;
create policy artwork_prices_select_public
  on public.artwork_prices
  for select
  to anon, authenticated
  using (true);

drop policy if exists testimonials_select_public on public.testimonials;
create policy testimonials_select_public
  on public.testimonials
  for select
  to anon, authenticated
  using (is_published);

drop policy if exists artworks_select_public on public.artworks;
create policy artworks_select_public
  on public.artworks
  for select
  to anon, authenticated
  using (is_published);

drop policy if exists artwork_images_select_public on public.artwork_images;
create policy artwork_images_select_public
  on public.artwork_images
  for select
  to anon, authenticated
  using (
    exists (
      select 1
        from public.artworks a
       where a.id = artwork_images.artwork_id
         and a.is_published
    )
  );

-- =============================================================================
-- Catalogue: admin read/write
-- =============================================================================
drop policy if exists categories_all_admin on public.categories;
create policy categories_all_admin
  on public.categories for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists tags_all_admin on public.tags;
create policy tags_all_admin
  on public.tags for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists artworks_all_admin on public.artworks;
create policy artworks_all_admin
  on public.artworks for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists artwork_images_all_admin on public.artwork_images;
create policy artwork_images_all_admin
  on public.artwork_images for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists artwork_tags_all_admin on public.artwork_tags;
create policy artwork_tags_all_admin
  on public.artwork_tags for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists regions_all_admin on public.regions;
create policy regions_all_admin
  on public.regions for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists artwork_prices_all_admin on public.artwork_prices;
create policy artwork_prices_all_admin
  on public.artwork_prices for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists testimonials_all_admin on public.testimonials;
create policy testimonials_all_admin
  on public.testimonials for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- =============================================================================
-- Money tables: admin read only, service-role writes
-- =============================================================================
drop policy if exists orders_select_admin on public.orders;
create policy orders_select_admin
  on public.orders for select to authenticated
  using (public.is_admin());

drop policy if exists order_items_select_admin on public.order_items;
create policy order_items_select_admin
  on public.order_items for select to authenticated
  using (public.is_admin());

drop policy if exists payments_select_admin on public.payments;
create policy payments_select_admin
  on public.payments for select to authenticated
  using (public.is_admin());

drop policy if exists refunds_select_admin on public.refunds;
create policy refunds_select_admin
  on public.refunds for select to authenticated
  using (public.is_admin());

drop policy if exists payment_webhook_events_select_admin on public.payment_webhook_events;
create policy payment_webhook_events_select_admin
  on public.payment_webhook_events for select to authenticated
  using (public.is_admin());

-- =============================================================================
-- Storage: artwork-images bucket
-- =============================================================================
insert into storage.buckets (id, name, public)
values ('artwork-images', 'artwork-images', true)
on conflict (id) do nothing;

drop policy if exists "artwork images are publicly readable" on storage.objects;
create policy "artwork images are publicly readable"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'artwork-images');

drop policy if exists "admins can upload artwork images" on storage.objects;
create policy "admins can upload artwork images"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'artwork-images' and public.is_admin());

drop policy if exists "admins can update artwork images" on storage.objects;
create policy "admins can update artwork images"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'artwork-images' and public.is_admin())
  with check (bucket_id = 'artwork-images' and public.is_admin());

drop policy if exists "admins can delete artwork images" on storage.objects;
create policy "admins can delete artwork images"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'artwork-images' and public.is_admin());
