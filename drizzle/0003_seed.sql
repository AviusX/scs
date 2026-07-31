-- Custom SQL migration file, put your code below! --

-- Seed data for the opening collection.
-- Executed as a single unit, with no statement-separator markers.

-- =============================================================================
-- Sacred Circles of the Soul — 00004_seed.sql
-- Seed data: categories, tags, regions, the opening collection of originals,
-- their images and multi-region prices, and collector testimonials.
--
-- Everything here is written to be safely re-runnable: natural keys (slugs,
-- region codes) drive ON CONFLICT DO NOTHING, and the tables without a natural
-- key are guarded with NOT EXISTS. Foreign keys are wired by slug lookup so no
-- uuids need to be hard-coded.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Categories
-- -----------------------------------------------------------------------------
insert into public.categories (slug, name, description) values
  ('ornate',      'Ornate',
   'Densely layered mandalas where Persian and Islamic ornament folds in on itself, petal after patient petal.'),
  ('traditional', 'Traditional',
   'Classical circular forms drawn from temple geometry — lotus, chakra and concentric ring held in timeless proportion.'),
  ('dot',         'Dot',
   'Painstaking dotwork in which thousands of individual points gather into light, gradient and bloom.'),
  ('thematic',    'Thematic',
   'Story-led mandalas built around a single deity, symbol or creature and the devotion it carries.')
on conflict (slug) do nothing;

-- -----------------------------------------------------------------------------
-- Tags
-- -----------------------------------------------------------------------------
insert into public.tags (slug, name) values
  ('sacred-geometry', 'Sacred Geometry'),
  ('meditation',      'Meditation'),
  ('peacock',         'Peacock'),
  ('shiva-shakti',    'Shiva Shakti'),
  ('dotwork',         'Dotwork'),
  ('floral',          'Floral'),
  ('spiritual',       'Spiritual'),
  ('acrylic',         'Acrylic'),
  ('mixed-media',     'Mixed Media'),
  ('chakra',          'Chakra')
on conflict (slug) do nothing;

-- -----------------------------------------------------------------------------
-- Regions
-- WORLD is the global fallback; EU is a zone; countries either hang off the EU
-- zone or stand alone (US, GB, IN).
-- -----------------------------------------------------------------------------
insert into public.regions (code, name, kind, currency, parent_id) values
  ('WORLD', 'Worldwide',     'world', 'usd', null),
  ('EU',    'European Union', 'zone',  'eur', null)
on conflict (code) do nothing;

-- Stand-alone countries (GB is deliberately NOT under the EU zone).
insert into public.regions (code, name, kind, currency, parent_id) values
  ('US', 'United States', 'country', 'usd', null),
  ('GB', 'United Kingdom', 'country', 'gbp', null),
  ('IN', 'India',          'country', 'inr', null)
on conflict (code) do nothing;

-- EU member countries inherit the EU zone price when they have none of their own.
insert into public.regions (code, name, kind, currency, parent_id)
select v.code, v.name, 'country'::public.region_kind, 'eur', eu.id
  from (values
    ('DE', 'Germany'),
    ('FR', 'France'),
    ('IT', 'Italy'),
    ('ES', 'Spain'),
    ('NL', 'Netherlands'),
    ('IE', 'Ireland'),
    ('AT', 'Austria'),
    ('BE', 'Belgium'),
    ('PT', 'Portugal'),
    ('FI', 'Finland')
  ) as v(code, name)
  cross join (select id from public.regions where code = 'EU') as eu
on conflict (code) do nothing;

-- =============================================================================
-- Artworks — the opening collection. Each is a one-of-a-kind original.
-- =============================================================================
insert into public.artworks
  (slug, title, description, story, medium, dimensions, year, category_id, status, is_published, is_featured)
values
  (
    'peacock-mandala',
    'The Peacock Mandala',
    'A deep green ground, laid over gesso and burnished until it glows, carries a mandala of jewel-like floral motifs that open outward like a peacock in full display. Turquoise, gold and inky blue collect at the tips of every petal the way an eye gathers at the tip of a feather. The piece is meant to be met slowly, from the centre outward, until the whole surface begins to shimmer.',
    'The peacock has always stood at the edge of the sacred in India — the bird that dances before rain, the mount of Kartikeya, the feather at Krishna''s brow. I began this mandala during a long green monsoon week, painting the base coat again and again until the surface felt like wet leaves. What emerged over the following month was less a bird than a hundred watchful eyes arranged in perfect order: divine watchfulness, the sense of being seen kindly. I painted the outermost ring last, on a morning when the light came back, and left its tips deliberately bright so the piece would always feel as though it were still opening.',
    'Acrylic on MDF',
    '20 inches',
    2025,
    (select id from public.categories where slug = 'thematic'),
    'available', true, true
  ),
  (
    'shiva-shakti-mandala',
    'The Shiva Shakti Mandala',
    'A meditation on union: the still, ash-grey principle of Shiva held inside the moving crimson of Shakti, with a Shri Chakra at the very centre. Interlocking triangles resolve into lotus petals, and the outer circle is left deliberately open — consciousness never quite closes. Worked in mixed media on paper, the surface holds both fine ink line and soft pigment bloom.',
    'This one began as a colour study rather than a painting. I wanted to know what happened when tantric palettes — the ash and the vermilion, the indigo and the gold leaf — were asked to share a single circle without either of them winning. The Shri Chakra at the centre took the longest; its nine interlocking triangles have to be true or the whole geometry lies. Around it I let the lotus petals soften and spread the way breath does. I left one small gap in the outer ring, which more than one visitor has pointed out to me as a mistake. It isn''t. It is the door.',
    'Mixed media on paper',
    '14 inches',
    2025,
    (select id from public.categories where slug = 'thematic'),
    'available', true, true
  ),
  (
    'ornate-mandala',
    'The Ornate Mandala',
    'Persian and Islamic ornament translated into the circle: arabesque scrollwork, tessellated stars and fine gold tracery layered into ring upon ring. Deep purples and midnight blues form the body of the work, warmed by a heart of yellow and burnt orange that seems to light the piece from behind. It rewards the kind of looking that lasts several minutes.',
    'I spent a winter with photographs of tilework — Isfahan, Fatehpur Sikri, the doorways of old Shimla churches — trying to understand how ornament creates calm rather than clutter. The answer, I found, is rhythm: a motif has to repeat often enough that the eye stops counting and starts resting. This mandala is my attempt at that threshold. The purple and blue went down in seven thin glazes so the darkness would have depth instead of flatness, and the warm centre was painted last, in a single sitting, as a small act of hope. It is the most laboured and the most peaceful thing I have made.',
    'Acrylic on MDF',
    '21.5 inches',
    2025,
    (select id from public.categories where slug = 'ornate'),
    'available', true, true
  ),
  (
    'botanical-dot-mandala',
    'The Botanical Dot Mandala',
    'Countless individual dots, placed one at a time on a black gesso ground, gather into blossoms of pink and white that graduate outward from a luminous core. Nothing here is brushed; every gradient is built from spacing and size alone. Seen from across a room it reads as a single flower, and up close it dissolves into thousands of quiet decisions.',
    'Dotwork is the most honest kind of patience I know. This piece took the better part of six weeks — some evenings I laid down a hundred dots, some evenings a thousand — and the black gesso ground meant every mistake stayed visible until it was absorbed into the pattern. I wanted structure and wildness in the same circle: the strict radial grid of the mandala underneath, and above it the soft, unruly grace of a garden in bloom. Somewhere around the fourth ring I stopped counting and simply listened to the tapping. That is where the painting actually began.',
    'Acrylic on MDF',
    '24 inches',
    2025,
    (select id from public.categories where slug = 'dot'),
    'available', true, true
  ),
  (
    'lotus-dawn-mandala',
    'The Lotus Dawn Mandala',
    'A traditional lotus-form mandala painted in the colours of first light — warm golds, apricot and dusty rose rising out of a pale ground. Eight principal petals open around a gilded seed, each tier lifting slightly in tone as it moves outward. It carries the particular stillness of a room just before the day starts asking anything of you.',
    'I painted this at the end of a difficult year, when the only hour that felt entirely mine was the one before sunrise. The lotus is the obvious image for that hour — rooted in silt, indifferent to it — but I did not want the piece to be a symbol so much as a temperature. So the palette came first: the golds mixed warm, the rose kept dusty rather than sweet, the ground left pale enough to breathe. The eight petals follow the classical eight-fold form, but I let their edges stay a little soft, the way things look before your eyes have properly woken up.',
    'Acrylic on canvas',
    '18 inches',
    2024,
    (select id from public.categories where slug = 'traditional'),
    'available', true, false
  ),
  (
    'om-chakra-mandala',
    'The Om Chakra Mandala',
    'Seven concentric rings move outward from a hand-lettered Om, each carrying the colour of a chakra as it rises from root to crown. The geometry stays classical and restrained so that the colour can do the work, deepening from earthen red through saffron and green into indigo and violet. A quiet, upright piece intended for a place where you sit.',
    'A student once asked me whether the chakras were something you could see. I said no, and then spent the next two months trying to paint them anyway. The discipline of this piece was restraint: one ring per centre, no ornament that did not earn its place, the syllable at the heart drawn by hand rather than traced so it would carry a pulse. I painted the rings in order, root upward, over seven sittings, and did not allow myself to start the next until the last was fully dry. By the violet I understood the question better than I did at the beginning.',
    'Acrylic on MDF',
    '16 inches',
    2024,
    (select id from public.categories where slug = 'traditional'),
    'available', true, false
  )
on conflict (slug) do nothing;

-- -----------------------------------------------------------------------------
-- Artwork <-> tag wiring
-- -----------------------------------------------------------------------------
insert into public.artwork_tags (artwork_id, tag_id)
select a.id, t.id
  from (values
    ('peacock-mandala',       'peacock'),
    ('peacock-mandala',       'spiritual'),
    ('peacock-mandala',       'acrylic'),
    ('peacock-mandala',       'floral'),
    ('peacock-mandala',       'sacred-geometry'),

    ('shiva-shakti-mandala',  'shiva-shakti'),
    ('shiva-shakti-mandala',  'sacred-geometry'),
    ('shiva-shakti-mandala',  'meditation'),
    ('shiva-shakti-mandala',  'mixed-media'),
    ('shiva-shakti-mandala',  'spiritual'),

    ('ornate-mandala',        'sacred-geometry'),
    ('ornate-mandala',        'meditation'),
    ('ornate-mandala',        'floral'),
    ('ornate-mandala',        'acrylic'),

    ('botanical-dot-mandala', 'dotwork'),
    ('botanical-dot-mandala', 'floral'),
    ('botanical-dot-mandala', 'meditation'),
    ('botanical-dot-mandala', 'acrylic'),

    ('lotus-dawn-mandala',    'floral'),
    ('lotus-dawn-mandala',    'meditation'),
    ('lotus-dawn-mandala',    'spiritual'),
    ('lotus-dawn-mandala',    'acrylic'),

    ('om-chakra-mandala',     'chakra'),
    ('om-chakra-mandala',     'meditation'),
    ('om-chakra-mandala',     'spiritual'),
    ('om-chakra-mandala',     'sacred-geometry'),
    ('om-chakra-mandala',     'acrylic')
  ) as v(artwork_slug, tag_slug)
  join public.artworks a on a.slug = v.artwork_slug
  join public.tags     t on t.slug = v.tag_slug
on conflict (artwork_id, tag_id) do nothing;

-- -----------------------------------------------------------------------------
-- Artwork images
-- Actual files are uploaded to the 'artwork-images' bucket separately;
-- only the storage path is seeded here.
-- -----------------------------------------------------------------------------
insert into public.artwork_images (artwork_id, storage_provider, storage_path, alt, position)
select a.id, 'supabase'::public.image_storage_provider,
       'seed/' || a.slug || '.png', a.title, 0
  from public.artworks a
 where a.slug in (
   'peacock-mandala', 'shiva-shakti-mandala', 'ornate-mandala',
   'botanical-dot-mandala', 'lotus-dawn-mandala', 'om-chakra-mandala'
 )
   and not exists (
     select 1 from public.artwork_images ai where ai.artwork_id = a.id
   );

-- -----------------------------------------------------------------------------
-- Prices
-- amount_minor is always the minor unit: cents for usd/eur, pence for gbp,
-- paise for inr. Note the DE row for the Peacock: a country price that
-- deliberately differs from the EU zone price, to exercise
-- country > zone > WORLD resolution.
-- -----------------------------------------------------------------------------
insert into public.artwork_prices (artwork_id, region_id, currency, amount_minor)
select a.id, r.id, v.currency, v.amount_minor
  from (values
    -- The Peacock Mandala — 20", the flagship of the collection
    ('peacock-mandala',       'WORLD', 'usd',   125000::bigint),
    ('peacock-mandala',       'US',    'usd',   125000::bigint),
    ('peacock-mandala',       'EU',    'eur',   115000::bigint),
    ('peacock-mandala',       'DE',    'eur',   118500::bigint),
    ('peacock-mandala',       'GB',    'gbp',    99500::bigint),
    ('peacock-mandala',       'IN',    'inr',  9500000::bigint),

    -- The Ornate Mandala — 21.5", the most laboured piece
    ('ornate-mandala',        'WORLD', 'usd',   115000::bigint),
    ('ornate-mandala',        'US',    'usd',   115000::bigint),
    ('ornate-mandala',        'EU',    'eur',   105000::bigint),
    ('ornate-mandala',        'GB',    'gbp',    92000::bigint),
    ('ornate-mandala',        'IN',    'inr',  8800000::bigint),

    -- The Botanical Dot Mandala — 24"
    ('botanical-dot-mandala', 'WORLD', 'usd',    85000::bigint),
    ('botanical-dot-mandala', 'US',    'usd',    85000::bigint),
    ('botanical-dot-mandala', 'EU',    'eur',    78000::bigint),
    ('botanical-dot-mandala', 'GB',    'gbp',    68000::bigint),
    ('botanical-dot-mandala', 'IN',    'inr',  6200000::bigint),

    -- The Shiva Shakti Mandala — 14", works on paper
    ('shiva-shakti-mandala',  'WORLD', 'usd',    65000::bigint),
    ('shiva-shakti-mandala',  'US',    'usd',    65000::bigint),
    ('shiva-shakti-mandala',  'EU',    'eur',    59500::bigint),
    ('shiva-shakti-mandala',  'GB',    'gbp',    52000::bigint),
    ('shiva-shakti-mandala',  'IN',    'inr',  4800000::bigint),

    -- The Lotus Dawn Mandala — 18"
    ('lotus-dawn-mandala',    'WORLD', 'usd',    55000::bigint),
    ('lotus-dawn-mandala',    'US',    'usd',    55000::bigint),
    ('lotus-dawn-mandala',    'EU',    'eur',    50000::bigint),
    ('lotus-dawn-mandala',    'GB',    'gbp',    44000::bigint),
    ('lotus-dawn-mandala',    'IN',    'inr',  3800000::bigint),

    -- The Om Chakra Mandala — 16"
    ('om-chakra-mandala',     'WORLD', 'usd',    45000::bigint),
    ('om-chakra-mandala',     'US',    'usd',    45000::bigint),
    ('om-chakra-mandala',     'EU',    'eur',    41000::bigint),
    ('om-chakra-mandala',     'GB',    'gbp',    36000::bigint),
    ('om-chakra-mandala',     'IN',    'inr',  2800000::bigint)
  ) as v(artwork_slug, region_code, currency, amount_minor)
  join public.artworks a on a.slug = v.artwork_slug
  join public.regions  r on r.code = v.region_code
on conflict (artwork_id, region_id) do nothing;

-- -----------------------------------------------------------------------------
-- Testimonials
-- Seeded only when the table is empty, since there is no natural key.
-- -----------------------------------------------------------------------------
insert into public.testimonials (author, location, quote, rating, position, is_published)
select v.author, v.location, v.quote, v.rating, v.position, true
  from (values
    (
      'Ananya Iyer', 'Bengaluru, India',
      'I hung the dot mandala opposite the chair where I sit in the mornings, and it has quietly changed that hour. There is so much detail that the mind gives up trying to hold all of it and simply settles. That, I think, is the point.',
      5, 0
    ),
    (
      'Marc Delacroix', 'Lyon, France',
      'I bought a piece after seeing photographs online and worried it would not survive the translation. It does. The layering of the glazes is something a screen cannot show you — the blues have a depth you only notice when you walk past at different times of day.',
      5, 1
    ),
    (
      'Colonel (Retd.) J. S. Rawat', 'Shimla, India',
      'I walked into the Shimla exhibition to escape the rain and stayed nearly an hour. My wife and I stood in front of the Shiva Shakti piece and neither of us spoke. We came back the next day with our daughter.',
      5, 2
    ),
    (
      'Hannah Whitfield', 'Bristol, United Kingdom',
      'What struck me was the discipline of it. Thousands of dots, all placed by hand, and not one of them careless. It feels less like decoration and more like a record of somebody''s attention.',
      5, 3
    ),
    (
      'Dr. Meenakshi Rao', 'Pune, India',
      'I gifted one to my mother after her surgery, and she keeps it where she does her evening prayers. She tells me she looks at the centre and forgets to be afraid. I cannot ask more of a painting than that.',
      5, 4
    ),
    (
      'Tobias Lindqvist', 'Helsinki, Finland',
      'A beautiful, deeply considered work and the framing advice was generous and honest. My only wish is that the shipping had been a little quicker — though it arrived immaculately packed, which mattered more.',
      4, 5
    )
  ) as v(author, location, quote, rating, position)
 where not exists (select 1 from public.testimonials);
