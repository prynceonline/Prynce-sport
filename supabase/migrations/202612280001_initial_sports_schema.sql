-- PRYNCE SPORT initial schema.
-- Public clients may read published sports data; trusted server jobs write using service_role.
create extension if not exists pgcrypto;

create table if not exists public.sports (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.countries (
  id uuid primary key default gen_random_uuid(),
  code char(2) not null unique,
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.competitions (
  id uuid primary key default gen_random_uuid(),
  sport_id uuid references public.sports(id) on delete restrict,
  country_id uuid references public.countries(id) on delete set null,
  name text not null,
  slug text not null,
  season text,
  provider text,
  provider_competition_id text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique(provider, provider_competition_id, season)
);

create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  country_id uuid references public.countries(id) on delete set null,
  name text not null,
  crest_url text,
  provider text,
  provider_team_id text,
  created_at timestamptz not null default now(),
  unique(provider, provider_team_id)
);

create table if not exists public.fixtures (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid references public.competitions(id) on delete set null,
  home_team_id uuid references public.teams(id) on delete set null,
  away_team_id uuid references public.teams(id) on delete set null,
  home_name text not null,
  away_name text not null,
  kickoff_at timestamptz,
  status text not null default 'SCHEDULED'
    check (status in ('SCHEDULED','LIVE','IN_PLAY','PAUSED','FINISHED','POSTPONED','SUSPENDED','CANCELLED','UNKNOWN')),
  home_score integer,
  away_score integer,
  minute integer,
  provider text not null,
  provider_fixture_id text not null,
  source_updated_at timestamptz,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique(provider, provider_fixture_id)
);

create index if not exists fixtures_kickoff_idx on public.fixtures(kickoff_at);
create index if not exists fixtures_status_idx on public.fixtures(status);
create index if not exists fixtures_competition_idx on public.fixtures(competition_id);

create table if not exists public.broadcast_sources (
  id uuid primary key default gen_random_uuid(),
  fixture_id uuid references public.fixtures(id) on delete cascade,
  competition_id uuid references public.competitions(id) on delete cascade,
  broadcaster_name text not null,
  official_url text not null,
  access_type text not null check (access_type in ('FREE_TO_AIR','FREE_OFFICIAL_STREAM','PAID','UNKNOWN')),
  territories text[] not null default '{}',
  rights_verified boolean not null default false,
  verification_notes text,
  verified_at timestamptz,
  active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (official_url like 'https://%')
);

create index if not exists broadcast_sources_fixture_idx on public.broadcast_sources(fixture_id);
create index if not exists broadcast_sources_active_idx on public.broadcast_sources(active, rights_verified);

-- Read-only public catalogue. Writes must be performed by trusted backend jobs.
do $$
declare
  t text;
begin
  foreach t in array array['sports','countries','competitions','teams','fixtures','broadcast_sources'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_public_read', t);
    if t = 'broadcast_sources' then
      execute 'create policy broadcast_sources_public_read on public.broadcast_sources for select to anon, authenticated using (active = true and rights_verified = true and access_type in (''FREE_TO_AIR'', ''FREE_OFFICIAL_STREAM''))';
    else
      execute format('create policy %I on public.%I for select to anon, authenticated using (true)', t || '_public_read', t);
    end if;
  end loop;
end $$;

-- Explicit grants make the intended read-only public catalogue accessible.
grant usage on schema public to anon, authenticated, service_role;
grant select on public.sports, public.countries, public.competitions, public.teams, public.fixtures, public.broadcast_sources to anon, authenticated;
grant all on public.sports, public.countries, public.competitions, public.teams, public.fixtures, public.broadcast_sources to service_role;
