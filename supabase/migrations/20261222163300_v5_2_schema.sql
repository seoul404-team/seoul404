-- Seoul404 v5.2 / V8 (2026-12-21). Exact DBML structure.
-- 2026-12-22: applied and verified in the production Supabase SQL Editor.
-- Supabase CLI migration history has not been updated; do not re-run on an installed schema.
-- Staging namespace keeps the production public catalogue untouched.
-- Do not expose raw content, user records, or unlock data through Data API.
-- Auth users already belong to Supabase; only reference auth.users.
begin;
create schema seoul404_v52;
revoke all on schema seoul404_v52 from public, anon, authenticated;

create table seoul404_v52.terms (
  scope text not null,
  code text not null,
  label_i18n jsonb not null,
  aliases_i18n jsonb,
  sort_order smallint not null default 0,
  primary key (scope, code),
  check (scope IN ('place','guide','item','tag')),
  check (jsonb_typeof(label_i18n) = 'object')
);
alter table seoul404_v52.terms enable row level security;

create table seoul404_v52.contents (
  id uuid primary key default gen_random_uuid(),
  kind text not null,
  category_code text not null,
  title_i18n jsonb not null,
  summary_i18n jsonb,
  image_path text,
  tip_i18n jsonb,
  card_path text,
  silhouette_path text,
  source_url text,
  checked_on date,
  published_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (id, kind),
  check (kind IN ('place','guide','item')),
  check (jsonb_typeof(title_i18n) = 'object'),
  check (tip_i18n IS NULL OR jsonb_typeof(tip_i18n) = 'object'),
  check (kind <> 'guide' OR (card_path IS NULL AND silhouette_path IS NULL)),
  check (card_path IS NULL OR silhouette_path IS NULL OR card_path <> silhouette_path)
);
create index on seoul404_v52.contents (kind, category_code);
alter table seoul404_v52.contents enable row level security;

create table seoul404_v52.content_tags (
  content_id uuid not null,
  tag_code text not null,
  scope text not null default 'tag',
  primary key (content_id, tag_code),
  check (scope = 'tag')
);
create index on seoul404_v52.content_tags (scope, tag_code, content_id);
alter table seoul404_v52.content_tags enable row level security;

create table seoul404_v52.areas (
  id text primary key,
  name_i18n jsonb not null,
  chapter_title_i18n jsonb,
  chapter_seq smallint unique,
  intro_i18n jsonb,
  check (chapter_seq IS NULL OR chapter_seq > 0),
  check (chapter_title_i18n IS NULL OR (chapter_seq IS NOT NULL AND jsonb_typeof(chapter_title_i18n) = 'object'))
);
alter table seoul404_v52.areas enable row level security;

create table seoul404_v52.places (
  content_id uuid primary key,
  kind text not null default 'place',
  area_id text not null,
  visibility text not null,
  unlock_game_id text,
  caption_i18n jsonb,
  hint_i18n jsonb,
  area_hint_i18n jsonb,
  hint_x numeric,
  hint_y numeric,
  lat numeric not null,
  lng numeric not null,
  address_i18n jsonb not null,
  hours jsonb,
  reason_i18n jsonb,
  directions_i18n jsonb,
  unique (area_id, unlock_game_id, content_id),
  check (kind = 'place'),
  check (visibility IN ('famous','hidden')),
  check ((visibility = 'hidden') = (unlock_game_id IS NOT NULL)),
  check (caption_i18n IS NULL OR jsonb_typeof(caption_i18n) = 'object'),
  check (lat BETWEEN -90 AND 90 AND lng BETWEEN -180 AND 180),
  check ((hint_x IS NULL) = (hint_y IS NULL)),
  check (hint_x BETWEEN 0 AND 1 AND hint_y BETWEEN 0 AND 1),
  check (visibility <> 'hidden' OR (hint_i18n IS NOT NULL AND area_hint_i18n IS NOT NULL))
);
create index on seoul404_v52.places (unlock_game_id, content_id);
create index on seoul404_v52.places (area_id, visibility);
alter table seoul404_v52.places enable row level security;

create table seoul404_v52.courses (
  id text primary key,
  title_i18n jsonb not null,
  summary_i18n jsonb,
  theme text,
  map_path text,
  duration_minutes smallint,
  sort_order smallint not null,
  check (theme IS NULL OR btrim(theme) <> ''),
  check (duration_minutes > 0)
);
alter table seoul404_v52.courses enable row level security;

create table seoul404_v52.course_places (
  course_id text not null,
  place_id uuid not null,
  role text not null,
  seq smallint not null,
  arrival_time time,
  walk_to_next_min smallint,
  note_i18n jsonb,
  primary key (course_id, place_id),
  unique (course_id, role, seq),
  check (role IN ('stop','nearby') AND seq > 0),
  check (role = 'stop' OR (arrival_time IS NULL AND walk_to_next_min IS NULL)),
  check (walk_to_next_min >= 0)
);
create index on seoul404_v52.course_places (place_id, course_id);
alter table seoul404_v52.course_places enable row level security;

create table seoul404_v52.guides (
  content_id uuid primary key,
  kind text not null default 'guide',
  layout text not null,
  sort_order smallint not null,
  check (kind = 'guide' AND layout IN ('list','slides'))
);
alter table seoul404_v52.guides enable row level security;

create table seoul404_v52.place_guides (
  place_id uuid not null,
  guide_id uuid not null,
  sort_order smallint not null,
  primary key (place_id, guide_id),
  unique (place_id, sort_order)
);
create index on seoul404_v52.place_guides (guide_id, place_id);
alter table seoul404_v52.place_guides enable row level security;

create table seoul404_v52.sequence_steps (
  id uuid primary key default gen_random_uuid(),
  guide_id uuid,
  area_id text,
  phase text not null,
  seq smallint not null,
  speaker text,
  title_i18n jsonb,
  body_i18n jsonb,
  image_path text,
  unique (guide_id, seq),
  unique (area_id, phase, seq),
  check (seq > 0),
  check ((phase = 'guide' AND guide_id IS NOT NULL AND area_id IS NULL) OR (phase IN ('opening','comic') AND area_id IS NOT NULL AND guide_id IS NULL)),
  check (body_i18n IS NOT NULL OR image_path IS NOT NULL)
);
alter table seoul404_v52.sequence_steps enable row level security;

create table seoul404_v52.items (
  content_id uuid primary key,
  kind text not null default 'item',
  source text not null,
  required_stars smallint unique,
  slot text not null,
  can_rotate boolean not null default false,
  asset_path text not null,
  story_i18n jsonb,
  unique (content_id, source),
  check (kind = 'item' AND source IN ('gift','game','stars')),
  check ((source = 'stars') = (required_stars IS NOT NULL)),
  check (required_stars > 0)
);
alter table seoul404_v52.items enable row level security;

create table seoul404_v52.games (
  id text primary key,
  area_id text,
  seq smallint not null,
  title_i18n jsonb not null,
  instructions_i18n jsonb not null,
  unit text not null,
  star_1 numeric not null,
  star_2 numeric not null,
  star_3 numeric not null,
  rule_version integer not null,
  card_place_id uuid unique,
  reward_item_id uuid unique,
  item_source text not null default 'game',
  published_at timestamptz,
  unique (area_id, id),
  check (seq > 0 AND rule_version > 0),
  check ((star_1 < star_2 AND star_2 < star_3) OR (star_1 > star_2 AND star_2 > star_3)),
  check (item_source = 'game'),
  check (area_id IS NULL OR btrim(area_id) <> ''),
  check (area_id IS NOT NULL OR card_place_id IS NULL),
  check (published_at IS NULL OR (reward_item_id IS NOT NULL AND (area_id IS NULL OR card_place_id IS NOT NULL)))
);
create unique index on seoul404_v52.games ((coalesce(area_id, '')), seq);
alter table seoul404_v52.games enable row level security;

create table seoul404_v52.countries (
  iso2 char(2) primary key,
  name_i18n jsonb not null,
  calling_code text not null,
  enabled boolean not null default true,
  check (iso2 ~ '^[A-Z]{2}$'),
  check (jsonb_typeof(name_i18n) = 'object')
);
alter table seoul404_v52.countries enable row level security;

create table seoul404_v52.contacts (
  id uuid primary key default gen_random_uuid(),
  country_iso2 char(2),
  purpose text not null,
  channel text not null,
  contact_type text,
  label_i18n jsonb not null,
  phone text,
  note_i18n jsonb,
  hours_i18n jsonb,
  source_url text,
  checked_on date,
  verified boolean not null default false,
  sort_order smallint not null default 0,
  check ((purpose = 'common' AND country_iso2 IS NULL) OR (purpose IN ('main','emergency') AND country_iso2 IS NOT NULL)),
  check (NOT verified OR (phone IS NOT NULL AND btrim(phone) <> '' AND checked_on IS NOT NULL AND source_url IS NOT NULL AND btrim(source_url) <> ''))
);
create index on seoul404_v52.contacts (country_iso2, purpose, sort_order);
alter table seoul404_v52.contacts enable row level security;

create table seoul404_v52.profiles (
  user_id uuid primary key,
  passport_no text not null unique,
  nickname text not null,
  popo_color text not null,
  created_at timestamptz not null default now(),
  travel_start date,
  travel_end date,
  gift_at timestamptz,
  onboarding_at timestamptz,
  ending_at timestamptz,
  room_version integer not null default 0,
  check (char_length(btrim(nickname)) BETWEEN 1 AND 12),
  check ((travel_start IS NULL) = (travel_end IS NULL)),
  check (travel_end >= travel_start AND room_version >= 0)
);
alter table seoul404_v52.profiles enable row level security;

create table seoul404_v52.game_runs (
  user_id uuid not null,
  run_id uuid not null,
  game_id text not null,
  rule_version integer not null,
  score numeric not null,
  stars smallint not null,
  delta_stars smallint not null,
  metrics jsonb not null default '{}'::jsonb,
  receipt jsonb not null,
  finished_at timestamptz not null,
  accepted_at timestamptz not null default now(),
  primary key (user_id, run_id),
  check (rule_version > 0 AND stars BETWEEN 0 AND 3 AND delta_stars BETWEEN 0 AND stars),
  check (jsonb_typeof(metrics) = 'object' AND jsonb_typeof(receipt) = 'object'),
  check (NOT (receipt ?| ARRAY['user_id','run_id','game_id','rule_version','score','stars','delta_stars','metrics','finished_at','accepted_at']))
);
create index on seoul404_v52.game_runs (user_id, game_id, stars);
create index on seoul404_v52.game_runs (user_id, accepted_at);
alter table seoul404_v52.game_runs enable row level security;

create table seoul404_v52.chapter_progress (
  user_id uuid not null,
  area_id text not null,
  opening_at timestamptz,
  cleared_at timestamptz,
  comic_at timestamptz,
  primary key (user_id, area_id),
  check (cleared_at IS NULL OR (opening_at IS NOT NULL AND cleared_at >= opening_at)),
  check (comic_at IS NULL OR (cleared_at IS NOT NULL AND comic_at >= cleared_at))
);
alter table seoul404_v52.chapter_progress enable row level security;

create table seoul404_v52.room_items (
  user_id uuid not null,
  item_id uuid not null,
  slot_key text,
  x numeric,
  y numeric,
  rotation numeric not null default 0,
  layer smallint not null default 0,
  primary key (user_id, item_id),
  unique (user_id, slot_key),
  check ((slot_key IS NULL AND x IS NOT NULL AND y IS NOT NULL) OR (slot_key IS NOT NULL AND x IS NULL AND y IS NULL)),
  check (x BETWEEN 0 AND 1 AND y BETWEEN 0 AND 1 AND layer >= 0)
);
alter table seoul404_v52.room_items enable row level security;

alter table seoul404_v52.contents add foreign key (kind, category_code) references seoul404_v52.terms (scope, code);
alter table seoul404_v52.content_tags add foreign key (content_id) references seoul404_v52.contents (id);
alter table seoul404_v52.content_tags add foreign key (scope, tag_code) references seoul404_v52.terms (scope, code);
alter table seoul404_v52.places add foreign key (content_id, kind) references seoul404_v52.contents (id, kind);
alter table seoul404_v52.guides add foreign key (content_id, kind) references seoul404_v52.contents (id, kind);
alter table seoul404_v52.items add foreign key (content_id, kind) references seoul404_v52.contents (id, kind);
alter table seoul404_v52.places add foreign key (area_id) references seoul404_v52.areas (id);
alter table seoul404_v52.course_places add foreign key (course_id) references seoul404_v52.courses (id);
alter table seoul404_v52.course_places add foreign key (place_id) references seoul404_v52.places (content_id);
alter table seoul404_v52.place_guides add foreign key (place_id) references seoul404_v52.places (content_id);
alter table seoul404_v52.place_guides add foreign key (guide_id) references seoul404_v52.guides (content_id);
alter table seoul404_v52.sequence_steps add foreign key (guide_id) references seoul404_v52.guides (content_id);
alter table seoul404_v52.sequence_steps add foreign key (area_id) references seoul404_v52.areas (id);
alter table seoul404_v52.games add foreign key (area_id) references seoul404_v52.areas (id);
alter table seoul404_v52.places add foreign key (area_id, unlock_game_id) references seoul404_v52.games (area_id, id);
alter table seoul404_v52.games add foreign key (area_id, id, card_place_id) references seoul404_v52.places (area_id, unlock_game_id, content_id);
alter table seoul404_v52.games add foreign key (reward_item_id, item_source) references seoul404_v52.items (content_id, source);
alter table seoul404_v52.contacts add foreign key (country_iso2) references seoul404_v52.countries (iso2);
alter table seoul404_v52.profiles add foreign key (user_id) references auth.users (id);
alter table seoul404_v52.game_runs add foreign key (user_id) references seoul404_v52.profiles (user_id);
alter table seoul404_v52.game_runs add foreign key (game_id) references seoul404_v52.games (id);
alter table seoul404_v52.chapter_progress add foreign key (user_id) references seoul404_v52.profiles (user_id);
alter table seoul404_v52.chapter_progress add foreign key (area_id) references seoul404_v52.areas (id);
alter table seoul404_v52.room_items add foreign key (user_id) references seoul404_v52.profiles (user_id);
alter table seoul404_v52.room_items add foreign key (item_id) references seoul404_v52.items (content_id);

revoke all on all tables in schema seoul404_v52 from public, anon, authenticated;

-- Stop the migration if the canonical inventory differs from the design.
do $$
begin
  if (select count(*) from information_schema.tables where table_schema = 'seoul404_v52' and table_type = 'BASE TABLE') <> 18
     or (select count(*) from information_schema.columns where table_schema = 'seoul404_v52') <> 145 then
    raise exception 'v5.2 schema inventory mismatch';
  end if;
end $$;
commit;
