-- Custom SQL migration file, put your code below! --

-- =============================================================================
-- Sacred Circles of the Soul — functions, triggers and privileges.
--
-- Everything in this file is outside Drizzle's schema model: the auth.users
-- foreign key, the updated_at trigger, the tsvector refresh machinery, the
-- profile-provisioning trigger, and the whole checkout/payment function suite.
-- Tables, enums and indexes live in 0000_init.sql.
--
-- This migration carries no statement-separator markers: it is executed as a
-- single unit so that dollar-quoted function bodies stay intact.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Extensions
-- -----------------------------------------------------------------------------

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
-- Note: on Postgres 13+ gen_random_uuid() also exists in pg_catalog, so the
-- column defaults below resolve regardless of where pgcrypto is installed.

-- -----------------------------------------------------------------------------
-- profiles.id -> auth.users(id)
-- Drizzle does not model Supabase's auth schema, so the foreign key that ties
-- a profile to its auth user is declared here.
-- -----------------------------------------------------------------------------
alter table public.profiles
  add constraint profiles_id_fkey
  foreign key (id) references auth.users (id) on delete cascade;

-- -----------------------------------------------------------------------------
-- Shared updated_at trigger function
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

comment on function public.set_updated_at() is
  'Generic BEFORE UPDATE trigger: stamps updated_at with now().';

-- =============================================================================
-- updated_at triggers
-- =============================================================================
do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'categories', 'tags', 'artworks', 'artwork_images', 'regions',
    'artwork_prices', 'orders', 'order_items', 'payments', 'refunds',
    'payment_webhook_events', 'testimonials'
  ]
  loop
    execute format('drop trigger if exists set_updated_at on public.%I', t);
    execute format(
      'create trigger set_updated_at before update on public.%I
         for each row execute function public.set_updated_at()', t);
  end loop;
end
$$;

-- -----------------------------------------------------------------------------
-- Object comments (not represented in the Drizzle schema)
-- -----------------------------------------------------------------------------

comment on table public.profiles is
  'Application profile mirrored from auth.users. Role elevation to admin is done out-of-band with the service role.';

comment on column public.artworks.reserved_until is
  'Soft reservation deadline. A reservation whose deadline has passed is treated as released (see release_expired_reservations()).';

comment on column public.artworks.reserved_by_order_id is
  'Order that holds the active reservation. Prevents an expired checkout''s release from freeing a newer checkout''s reservation.';

comment on column public.regions.currency is
  'Default display/charge currency for the region, ISO 4217 lowercase (e.g. ''usd'').';

-- =============================================================================
-- Full-text search
--
-- The weighted vector is: title (A) > description + story (B) >
-- category name + tag names (C).
--
-- Recursion safety: artworks_refresh_search_vector() only ever writes the
-- `search_vector` column, and the artworks trigger is declared
-- `AFTER UPDATE OF title, description, story, category_id`, so the write-back
-- cannot re-fire it. pg_trigger_depth() is additionally used as a belt-and-
-- braces guard on the artworks trigger.
-- =============================================================================
create or replace function public.artworks_refresh_search_vector(p_artwork_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.artworks a
  set search_vector =
        setweight(to_tsvector('english', coalesce(a.title, '')), 'A')
     || setweight(to_tsvector('english',
          coalesce(a.description, '') || ' ' || coalesce(a.story, '')), 'B')
     || setweight(to_tsvector('english', coalesce(
          (select c.name from public.categories c where c.id = a.category_id), '')), 'C')
     || setweight(to_tsvector('english', coalesce(
          (select string_agg(tg.name, ' ' order by tg.name)
             from public.artwork_tags atg
             join public.tags tg on tg.id = atg.tag_id
            where atg.artwork_id = a.id), '')), 'C')
  where a.id = p_artwork_id;
end;
$$;

comment on function public.artworks_refresh_search_vector(uuid) is
  'Recomputes the weighted tsvector for a single artwork (title/description/story/category/tags).';

-- --- artworks ----------------------------------------------------------------
create or replace function public.artworks_search_vector_trigger()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.artworks_refresh_search_vector(new.id);
  return null;
end;
$$;

drop trigger if exists artworks_refresh_search_vector on public.artworks;
create trigger artworks_refresh_search_vector
  after insert or update of title, description, story, category_id
  on public.artworks
  for each row
  when (pg_trigger_depth() < 2)
  execute function public.artworks_search_vector_trigger();

-- --- artwork_tags ------------------------------------------------------------
create or replace function public.artwork_tags_search_vector_trigger()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.artworks_refresh_search_vector(coalesce(new.artwork_id, old.artwork_id));
  return null;
end;
$$;

drop trigger if exists artwork_tags_refresh_search_vector on public.artwork_tags;
create trigger artwork_tags_refresh_search_vector
  after insert or delete
  on public.artwork_tags
  for each row
  execute function public.artwork_tags_search_vector_trigger();

-- --- tags (renames) ----------------------------------------------------------
create or replace function public.tags_search_vector_trigger()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  r record;
begin
  for r in
    select atg.artwork_id from public.artwork_tags atg where atg.tag_id = new.id
  loop
    perform public.artworks_refresh_search_vector(r.artwork_id);
  end loop;
  return null;
end;
$$;

drop trigger if exists tags_refresh_search_vector on public.tags;
create trigger tags_refresh_search_vector
  after update of name
  on public.tags
  for each row
  when (old.name is distinct from new.name)
  execute function public.tags_search_vector_trigger();

-- --- categories (renames) ----------------------------------------------------
create or replace function public.categories_search_vector_trigger()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  r record;
begin
  for r in
    select a.id from public.artworks a where a.category_id = new.id
  loop
    perform public.artworks_refresh_search_vector(r.id);
  end loop;
  return null;
end;
$$;

drop trigger if exists categories_refresh_search_vector on public.categories;
create trigger categories_refresh_search_vector
  after update of name
  on public.categories
  for each row
  when (old.name is distinct from new.name)
  execute function public.categories_search_vector_trigger();

-- =============================================================================
-- auth.users -> public.profiles
-- =============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, role)
  values (
    new.id,
    -- some providers (e.g. phone-only sign-in) can yield a null email;
    -- profiles.email is NOT NULL + UNIQUE so synthesise a stable placeholder.
    coalesce(nullif(new.email, ''), new.id::text || '@no-email.local'),
    'customer'
  )
  on conflict do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- =============================================================================
-- Sacred Circles of the Soul — 00002_functions.sql
-- Checkout / payment database functions.
--
-- Concurrency model
-- -----------------
-- Every artwork is unique and sells exactly once, so correctness comes from
-- pessimistic row locks on `public.artworks`. Every function that touches
-- availability locks the relevant artwork rows with
-- `... ORDER BY id FOR UPDATE`, i.e. always in ascending id order, which gives
-- a canonical lock ordering and makes deadlocks between concurrent checkouts
-- impossible.
--
-- All functions are SECURITY DEFINER with a pinned search_path. Everything
-- that mutates money or availability is service-role only; only the two read
-- helpers (resolve_artwork_price, search_artworks) are exposed to anon.
-- =============================================================================

-- =============================================================================
-- 7. resolve_artwork_price — country > zone (parent chain) > WORLD
-- =============================================================================
create or replace function public.resolve_artwork_price(
  p_artwork_id  uuid,
  p_region_code text default 'WORLD'
)
returns table (
  currency     text,
  amount_minor bigint,
  region_code  text
)
language sql
stable
security definer
set search_path = public
as $$
  with recursive chain as (
    -- depth 0 = the most specific region (usually a country)
    select r.id, r.code, r.parent_id, 0 as depth
      from public.regions r
     where upper(r.code) = upper(coalesce(nullif(trim(p_region_code), ''), 'WORLD'))
    union all
    -- ...then walk up the parent chain (country -> zone -> ...)
    select p.id, p.code, p.parent_id, c.depth + 1
      from public.regions p
      join chain c on p.id = c.parent_id
  ),
  candidates as (
    select c.depth, c.code, ap.currency, ap.amount_minor
      from chain c
      join public.artwork_prices ap
        on ap.region_id = c.id
       and ap.artwork_id = p_artwork_id
    union all
    -- global fallback, always least specific
    select 1000000 as depth, w.code, ap.currency, ap.amount_minor
      from public.regions w
      join public.artwork_prices ap
        on ap.region_id = w.id
       and ap.artwork_id = p_artwork_id
     where upper(w.code) = 'WORLD'
  )
  select candidates.currency, candidates.amount_minor, candidates.code
    from candidates
   order by candidates.depth
   limit 1;
$$;

comment on function public.resolve_artwork_price(uuid, text) is
  'Resolves the effective price for an artwork in a region: exact region, then parent chain, then WORLD.';

-- =============================================================================
-- 8. search_artworks — public catalogue search
-- =============================================================================
create or replace function public.search_artworks(
  p_query         text   default null,
  p_category_slug text   default null,
  p_region_code   text   default 'WORLD',
  p_min_minor     bigint default null,
  p_max_minor     bigint default null
)
returns table (
  id                     uuid,
  slug                   text,
  title                  text,
  status                 public.artwork_status,
  is_featured            boolean,
  category_name          text,
  category_slug          text,
  currency               text,
  amount_minor           bigint,
  price_region_code      text,
  image_storage_path     text,
  image_storage_provider public.image_storage_provider,
  image_public_url       text,
  rank                   real,
  created_at             timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  with q as (
    select case
             when coalesce(trim(p_query), '') = '' then null
             else websearch_to_tsquery('english', p_query)
           end as tsq
  )
  select
    a.id,
    a.slug,
    a.title,
    a.status,
    a.is_featured,
    c.name,
    c.slug,
    pr.currency,
    pr.amount_minor,
    pr.region_code,
    img.storage_path,
    img.storage_provider,
    img.public_url,
    case when q.tsq is null then 0::real else ts_rank(a.search_vector, q.tsq) end,
    a.created_at
  from public.artworks a
  cross join q
  join public.categories c on c.id = a.category_id
  left join lateral public.resolve_artwork_price(a.id, p_region_code) pr on true
  left join lateral (
    select ai.storage_path, ai.storage_provider, ai.public_url
      from public.artwork_images ai
     where ai.artwork_id = a.id
     order by ai.position asc, ai.created_at asc
     limit 1
  ) img on true
  where a.is_published
    and (q.tsq is null or a.search_vector @@ q.tsq)
    and (coalesce(trim(p_category_slug), '') = '' or c.slug = lower(trim(p_category_slug)))
    and (p_min_minor is null or pr.amount_minor >= p_min_minor)
    and (p_max_minor is null or pr.amount_minor <= p_max_minor)
  order by
    case when q.tsq is null then 0::real else ts_rank(a.search_vector, q.tsq) end desc,
    a.is_featured desc,
    a.created_at desc;
$$;

comment on function public.search_artworks(text, text, text, bigint, bigint) is
  'Public catalogue search: full-text (websearch syntax), category and resolved-price filters.';

-- =============================================================================
-- 6. release_expired_reservations — lazy sweeper
-- =============================================================================
create or replace function public.release_expired_reservations()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ids      uuid[];
  v_released integer := 0;
begin
  select array_agg(distinct a.id order by a.id)
    into v_ids
    from public.artworks a
   where a.status = 'reserved'
     and a.reserved_until is not null
     and a.reserved_until < now();

  if v_ids is null then
    return 0;
  end if;

  -- Canonical lock order.
  perform 1 from public.artworks a where a.id = any(v_ids) order by a.id for update;

  -- Expire the still-pending payments attached to those reservations...
  update public.payments p
     set status = 'expired'
   where p.status in ('pending', 'processing')
     and p.order_id in (
       select oi.order_id
         from public.order_items oi
         join public.orders o on o.id = oi.order_id
        where oi.artwork_id = any(v_ids)
          and o.status = 'pending'
     );

  -- ...and the orders themselves.
  update public.orders o
     set status = 'expired'
   where o.status = 'pending'
     and o.id in (
       select oi.order_id
         from public.order_items oi
        where oi.artwork_id = any(v_ids)
     );

  -- Finally free the artworks (never touch anything that became 'sold').
  update public.artworks a
     set status = 'available',
         reserved_until = null,
         reserved_by_order_id = null
   where a.id = any(v_ids)
     and a.status = 'reserved'
     and a.reserved_until is not null
     and a.reserved_until < now();

  get diagnostics v_released = row_count;
  return v_released;
end;
$$;

comment on function public.release_expired_reservations() is
  'Frees artworks whose reservation window lapsed and expires their still-pending orders/payments. Safe to call opportunistically.';

-- =============================================================================
-- 1. reserve_artworks_for_checkout
-- =============================================================================
create or replace function public.reserve_artworks_for_checkout(
  p_artwork_ids         uuid[],
  p_currency            text,
  p_region_code         text,
  p_provider            public.payment_provider default 'stripe',
  p_reservation_minutes int default 30
)
returns table (
  order_id           uuid,
  payment_id         uuid,
  amount_total_minor bigint
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ids            uuid[];
  v_now            timestamptz := now();
  v_reserved_until timestamptz;
  v_currency       text := lower(coalesce(trim(p_currency), ''));
  v_region_code    text := upper(coalesce(nullif(trim(p_region_code), ''), 'WORLD'));
  v_minutes        int  := greatest(coalesce(p_reservation_minutes, 30), 1);
  v_order_id       uuid;
  v_payment_id     uuid;
  v_total          bigint := 0;
  v_items          jsonb  := '[]'::jsonb;
  v_found          int;
  r                record;
  v_price          record;
begin
  if v_currency = '' then
    raise exception 'A currency is required to start a checkout'
      using errcode = '22023';
  end if;

  -- Canonical, de-duplicated, sorted id list (deadlock-free lock ordering).
  select array_agg(distinct t.id order by t.id)
    into v_ids
    from unnest(coalesce(p_artwork_ids, '{}'::uuid[])) as t(id)
   where t.id is not null;

  if v_ids is null or array_length(v_ids, 1) is null then
    raise exception 'No artworks were supplied for checkout'
      using errcode = '22023';
  end if;

  -- Take the locks first; everything below reads the locked snapshot.
  perform 1 from public.artworks a where a.id = any(v_ids) order by a.id for update;

  select count(*) into v_found from public.artworks a where a.id = any(v_ids);
  if v_found <> array_length(v_ids, 1) then
    raise exception 'One or more selected artworks no longer exist'
      using errcode = 'P0002';
  end if;

  -- Validate availability + resolve prices.
  for r in
    select a.id, a.title, a.status, a.reserved_until, a.is_published
      from public.artworks a
     where a.id = any(v_ids)
     order by a.id
  loop
    if not r.is_published then
      raise exception '"%" is not available for purchase', r.title
        using errcode = 'P0001';
    end if;

    if r.status = 'sold' then
      raise exception '"%" has already found its home and is no longer available', r.title
        using errcode = 'P0001';
    end if;

    -- A reservation that has lapsed is treated as available (lazy release);
    -- the UPDATE below overwrites it anyway.
    if r.status = 'reserved'
       and r.reserved_until is not null
       and r.reserved_until > v_now then
      raise exception '"%" is currently held in another checkout, please try again shortly', r.title
        using errcode = 'P0001';
    end if;

    select rp.currency, rp.amount_minor
      into v_price
      from public.resolve_artwork_price(r.id, v_region_code) rp;

    if not found or v_price.amount_minor is null then
      raise exception 'No price is configured for "%" in region %', r.title, v_region_code
        using errcode = 'P0002';
    end if;

    if lower(v_price.currency) <> v_currency then
      raise exception 'Currency mismatch for "%": expected %, resolved %',
        r.title, upper(v_currency), upper(v_price.currency)
        using errcode = '22023';
    end if;

    v_total := v_total + v_price.amount_minor;
    v_items := v_items || jsonb_build_object(
      'artwork_id',   r.id,
      'title',        r.title,
      'amount_minor', v_price.amount_minor,
      'currency',     lower(v_price.currency)
    );
  end loop;

  -- Expire the previous holders of any lapsed reservations we are taking over,
  -- so their eventual webhook release cannot touch our new reservation.
  update public.payments p
     set status = 'expired'
   where p.status in ('pending', 'processing')
     and p.order_id in (
       select a.reserved_by_order_id from public.artworks a
        where a.id = any(v_ids) and a.reserved_by_order_id is not null
     );

  update public.orders o
     set status = 'expired'
   where o.status = 'pending'
     and o.id in (
       select a.reserved_by_order_id from public.artworks a
        where a.id = any(v_ids) and a.reserved_by_order_id is not null
     );

  -- Order first (the reservation records which order holds it).
  insert into public.orders (status, currency, amount_total_minor, region_code)
  values ('pending', v_currency, v_total, v_region_code)
  returning orders.id into v_order_id;

  -- Reserve.
  v_reserved_until := v_now + make_interval(mins => v_minutes);

  update public.artworks a
     set status = 'reserved',
         reserved_until = v_reserved_until,
         reserved_by_order_id = v_order_id
   where a.id = any(v_ids);

  insert into public.order_items (order_id, artwork_id, title_snapshot, amount_minor, currency)
  select v_order_id,
         (it.item ->> 'artwork_id')::uuid,
         it.item ->> 'title',
         (it.item ->> 'amount_minor')::bigint,
         it.item ->> 'currency'
    from jsonb_array_elements(v_items) as it(item);

  insert into public.payments (order_id, provider, status, currency, amount_minor)
  values (v_order_id, p_provider, 'pending', v_currency, v_total)
  returning payments.id into v_payment_id;

  return query select v_order_id, v_payment_id, v_total;
end;
$$;

comment on function public.reserve_artworks_for_checkout(uuid[], text, text, public.payment_provider, int) is
  'Atomically reserves a set of originals and creates the pending order/payment. Raises (rolling the whole txn back) if any piece is unavailable.';

-- =============================================================================
-- 2. attach_provider_checkout
-- =============================================================================
create or replace function public.attach_provider_checkout(
  p_payment_id           uuid,
  p_provider_checkout_id text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_rows int;
begin
  update public.payments p
     set provider_checkout_id = p_provider_checkout_id,
         status = 'processing'
   where p.id = p_payment_id;

  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    raise exception 'Payment % not found', p_payment_id using errcode = 'P0002';
  end if;
end;
$$;

comment on function public.attach_provider_checkout(uuid, text) is
  'Records the provider checkout/session id on a pending payment and moves it to ''processing''.';

-- =============================================================================
-- 3. complete_payment
-- =============================================================================
create or replace function public.complete_payment(
  p_payment_id          uuid,
  p_provider_payment_id text,
  p_customer_email      text,
  p_shipping_address    jsonb,
  p_raw                 jsonb
)
returns public.payment_status
language plpgsql
security definer
set search_path = public
as $$
declare
  v_payment public.payments%rowtype;
  v_ids     uuid[];
  v_sold    boolean;
begin
  select * into v_payment
    from public.payments p
   where p.id = p_payment_id
   for update;

  if not found then
    raise exception 'Payment % not found', p_payment_id using errcode = 'P0002';
  end if;

  -- Idempotency: webhooks are delivered at-least-once.
  if v_payment.status = 'succeeded' then
    return 'succeeded'::public.payment_status;
  end if;

  -- Lock the order, then the artworks (ascending id).
  perform 1 from public.orders o where o.id = v_payment.order_id for update;

  select array_agg(distinct oi.artwork_id order by oi.artwork_id)
    into v_ids
    from public.order_items oi
   where oi.order_id = v_payment.order_id;

  if v_ids is not null then
    perform 1 from public.artworks a where a.id = any(v_ids) order by a.id for update;
  end if;

  -- Did anything get sold out from under this checkout?
  select exists (
    select 1 from public.artworks a
     where a.id = any(coalesce(v_ids, '{}'::uuid[]))
       and a.status = 'sold'
  ) into v_sold;

  if v_sold then
    -- Money was captured for a piece we can no longer deliver: park it for a human.
    update public.payments p
       set status = 'requires_attention',
           provider_payment_id = coalesce(p_provider_payment_id, p.provider_payment_id),
           raw_provider_data = coalesce(p_raw, p.raw_provider_data)
     where p.id = p_payment_id;

    update public.orders o
       set status = 'requires_attention',
           customer_email = coalesce(p_customer_email, o.customer_email),
           shipping_address = coalesce(p_shipping_address, o.shipping_address)
     where o.id = v_payment.order_id;

    return 'requires_attention'::public.payment_status;
  end if;

  -- Happy path.
  update public.artworks a
     set status = 'sold',
         reserved_until = null,
         reserved_by_order_id = null
   where a.id = any(coalesce(v_ids, '{}'::uuid[]));

  update public.orders o
     set status = 'paid',
         customer_email = coalesce(p_customer_email, o.customer_email),
         shipping_address = coalesce(p_shipping_address, o.shipping_address)
   where o.id = v_payment.order_id;

  update public.payments p
     set status = 'succeeded',
         provider_payment_id = coalesce(p_provider_payment_id, p.provider_payment_id),
         raw_provider_data = coalesce(p_raw, p.raw_provider_data)
   where p.id = p_payment_id;

  return 'succeeded'::public.payment_status;
end;
$$;

comment on function public.complete_payment(uuid, text, text, jsonb, jsonb) is
  'Idempotently settles a payment: marks the originals sold and the order paid, or flags requires_attention on an oversell.';

-- =============================================================================
-- 4. release_checkout
-- =============================================================================
create or replace function public.release_checkout(
  p_payment_id  uuid,
  p_new_status  public.payment_status default 'expired'
)
returns public.payment_status
language plpgsql
security definer
set search_path = public
as $$
declare
  v_payment      public.payments%rowtype;
  v_ids          uuid[];
  v_order_status public.order_status;
begin
  select * into v_payment
    from public.payments p
   where p.id = p_payment_id
   for update;

  if not found then
    raise exception 'Payment % not found', p_payment_id using errcode = 'P0002';
  end if;

  -- Idempotent: only pending/processing checkouts can be released.
  if v_payment.status not in ('pending', 'processing') then
    return v_payment.status;
  end if;

  perform 1 from public.orders o where o.id = v_payment.order_id for update;

  select array_agg(distinct oi.artwork_id order by oi.artwork_id)
    into v_ids
    from public.order_items oi
   where oi.order_id = v_payment.order_id;

  if v_ids is not null then
    perform 1 from public.artworks a where a.id = any(v_ids) order by a.id for update;
  end if;

  v_order_status := case p_new_status
                      when 'expired'            then 'expired'
                      when 'failed'             then 'failed'
                      when 'requires_attention' then 'requires_attention'
                      else 'failed'
                    end::public.order_status;

  update public.payments p
     set status = p_new_status
   where p.id = p_payment_id;

  update public.orders o
     set status = v_order_status
   where o.id = v_payment.order_id
     and o.status = 'pending';

  -- Only reservations held by THIS order go back on the wall; anything sold,
  -- or re-reserved by a newer checkout, stays untouched.
  update public.artworks a
     set status = 'available',
         reserved_until = null,
         reserved_by_order_id = null
   where a.id = any(coalesce(v_ids, '{}'::uuid[]))
     and a.status = 'reserved'
     and a.reserved_by_order_id = v_payment.order_id;

  return p_new_status;
end;
$$;

comment on function public.release_checkout(uuid, public.payment_status) is
  'Releases an abandoned/failed checkout: frees the reserved originals and marks the order+payment expired or failed. Idempotent.';

-- =============================================================================
-- 5. apply_refund
-- =============================================================================
create or replace function public.apply_refund(
  p_payment_id         uuid,
  p_provider           public.payment_provider,
  p_provider_refund_id text,
  p_amount_minor       bigint,
  p_currency           text,
  p_status             public.refund_status,
  p_reason             text default null
)
returns public.payment_status
language plpgsql
security definer
set search_path = public
as $$
declare
  v_payment    public.payments%rowtype;
  v_refunded   bigint := 0;
  v_new_status public.payment_status;
begin
  select * into v_payment
    from public.payments p
   where p.id = p_payment_id
   for update;

  if not found then
    raise exception 'Payment % not found', p_payment_id using errcode = 'P0002';
  end if;

  insert into public.refunds (
    payment_id, provider, provider_refund_id, amount_minor, currency, status, reason
  )
  values (
    p_payment_id, p_provider, p_provider_refund_id, p_amount_minor,
    lower(p_currency), p_status, p_reason
  )
  on conflict (provider, provider_refund_id) do update
    set payment_id   = excluded.payment_id,
        amount_minor = excluded.amount_minor,
        currency     = excluded.currency,
        status       = excluded.status,
        reason       = coalesce(excluded.reason, refunds.reason);

  select coalesce(sum(r.amount_minor), 0)
    into v_refunded
    from public.refunds r
   where r.payment_id = p_payment_id
     and r.status = 'succeeded';

  v_new_status := case
                    when v_refunded >= v_payment.amount_minor and v_refunded > 0
                      then 'refunded'
                    when v_refunded > 0
                      then 'partially_refunded'
                    else v_payment.status
                  end::public.payment_status;

  update public.payments p
     set amount_refunded_minor = v_refunded,
         status = v_new_status
   where p.id = p_payment_id;

  -- Only a full refund rolls the order back; a partial refund leaves it 'paid'.
  if v_new_status = 'refunded' then
    update public.orders o
       set status = 'refunded'
     where o.id = v_payment.order_id;
  end if;

  -- Deliberately does NOT return artworks to 'available': whether a refunded
  -- original goes back on sale is an editorial decision made in the Studio.
  return v_new_status;
end;
$$;

comment on function public.apply_refund(uuid, public.payment_provider, text, bigint, text, public.refund_status, text) is
  'Upserts a provider refund and recomputes the payment/order refund state. Never re-lists the artwork.';

-- =============================================================================
-- Privileges
--
-- Default PUBLIC EXECUTE is revoked from every function here. Only the two
-- read helpers are re-granted to anon/authenticated; everything else is
-- service-role only (the app calls it with the service-role key).
-- =============================================================================
revoke all on function public.resolve_artwork_price(uuid, text)                     from public, anon, authenticated;
revoke all on function public.search_artworks(text, text, text, bigint, bigint)     from public, anon, authenticated;
revoke all on function public.release_expired_reservations()                        from public, anon, authenticated;
revoke all on function public.reserve_artworks_for_checkout(uuid[], text, text, public.payment_provider, int)
                                                                                    from public, anon, authenticated;
revoke all on function public.attach_provider_checkout(uuid, text)                  from public, anon, authenticated;
revoke all on function public.complete_payment(uuid, text, text, jsonb, jsonb)      from public, anon, authenticated;
revoke all on function public.release_checkout(uuid, public.payment_status)         from public, anon, authenticated;
revoke all on function public.apply_refund(uuid, public.payment_provider, text, bigint, text, public.refund_status, text)
                                                                                    from public, anon, authenticated;
revoke all on function public.artworks_refresh_search_vector(uuid)                  from public, anon, authenticated;

-- Read helpers: safe for the public catalogue.
grant execute on function public.resolve_artwork_price(uuid, text)                 to anon, authenticated, service_role;
grant execute on function public.search_artworks(text, text, text, bigint, bigint) to anon, authenticated, service_role;

-- Service-role only.
grant execute on function public.release_expired_reservations()                    to service_role;
grant execute on function public.reserve_artworks_for_checkout(uuid[], text, text, public.payment_provider, int)
                                                                                   to service_role;
grant execute on function public.attach_provider_checkout(uuid, text)              to service_role;
grant execute on function public.complete_payment(uuid, text, text, jsonb, jsonb)  to service_role;
grant execute on function public.release_checkout(uuid, public.payment_status)     to service_role;
grant execute on function public.apply_refund(uuid, public.payment_provider, text, bigint, text, public.refund_status, text)
                                                                                   to service_role;
grant execute on function public.artworks_refresh_search_vector(uuid)              to service_role;
