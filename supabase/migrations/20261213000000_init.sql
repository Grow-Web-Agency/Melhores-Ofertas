-- Esquema inicial: categorias, produtos, cliques + RLS + funções de analytics

create extension if not exists pgcrypto;

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  icon text,
  image_url text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  asin text,
  title text not null,
  image_url text,
  price numeric(10,2),
  old_price numeric(10,2),
  currency text not null default 'EUR',
  rating numeric(2,1),
  affiliate_url text not null,
  final_url text,
  category_id uuid references public.categories(id) on delete set null,
  featured boolean not null default false,
  badge text,
  description text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists products_category_idx on public.products(category_id);
create index if not exists products_active_idx on public.products(active, created_at desc);

create table if not exists public.clicks (
  id bigint generated always as identity primary key,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  referrer text,
  device text,
  country text,
  ip_hash text,
  utm_source text
);

create index if not exists clicks_product_created_idx on public.clicks(product_id, created_at desc);
create index if not exists clicks_created_idx on public.clicks(created_at desc);

-- updated_at automático
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists products_touch on public.products;
create trigger products_touch before update on public.products
for each row execute function public.touch_updated_at();

-- RLS ---------------------------------------------------------------------
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.clicks enable row level security;

drop policy if exists "categories public read" on public.categories;
create policy "categories public read" on public.categories
  for select using (true);

drop policy if exists "categories admin all" on public.categories;
create policy "categories admin all" on public.categories
  for all to authenticated using (true) with check (true);

drop policy if exists "products public read" on public.products;
create policy "products public read" on public.products
  for select using (active or auth.role() = 'authenticated');

drop policy if exists "products admin all" on public.products;
create policy "products admin all" on public.products
  for all to authenticated using (true) with check (true);

-- clicks: sem escrita pública (só a service role, em /api/go). Admin pode ler.
drop policy if exists "clicks admin read" on public.clicks;
create policy "clicks admin read" on public.clicks
  for select to authenticated using (true);

-- Contagem de cliques por produto (para a fila "Mais clicados" — pública, sem dados pessoais)
create or replace function public.popular_products(p_days int default 30, p_limit int default 12)
returns setof public.products
language sql stable security definer set search_path = public as $$
  select p.* from public.products p
  left join public.clicks c on c.product_id = p.id and c.created_at > now() - make_interval(days => p_days)
  where p.active
  group by p.id
  order by count(c.id) desc, p.created_at desc
  limit p_limit;
$$;

-- Funções de analytics (só para utilizadores autenticados) -------------------
create or replace function public.assert_admin() returns void
language plpgsql as $$
begin
  if auth.role() <> 'authenticated' then
    raise exception 'not authorized';
  end if;
end $$;

create or replace function public.clicks_by_day(p_from timestamptz, p_to timestamptz, p_product uuid default null)
returns table(day date, clicks bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.assert_admin();
  return query
  select d::date as day, count(c.id) as clicks
  from generate_series(date_trunc('day', p_from), date_trunc('day', p_to), interval '1 day') d
  left join public.clicks c
    on date_trunc('day', c.created_at) = d
   and (p_product is null or c.product_id = p_product)
  group by d order by d;
end $$;

create or replace function public.top_products(p_from timestamptz, p_to timestamptz, p_limit int default 10)
returns table(product_id uuid, title text, image_url text, clicks bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.assert_admin();
  return query
  select p.id, p.title, p.image_url, count(c.id) as clicks
  from public.clicks c join public.products p on p.id = c.product_id
  where c.created_at between p_from and p_to
  group by p.id order by clicks desc limit p_limit;
end $$;

create or replace function public.clicks_breakdown(p_from timestamptz, p_to timestamptz, p_dim text)
returns table(label text, clicks bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.assert_admin();
  if p_dim = 'category' then
    return query
    select coalesce(cat.name, 'Sem categoria'), count(c.id)
    from public.clicks c
    join public.products p on p.id = c.product_id
    left join public.categories cat on cat.id = p.category_id
    where c.created_at between p_from and p_to
    group by 1 order by 2 desc;
  elsif p_dim = 'device' then
    return query
    select coalesce(c.device, 'desconhecido'), count(c.id) from public.clicks c
    where c.created_at between p_from and p_to group by 1 order by 2 desc;
  elsif p_dim = 'country' then
    return query
    select coalesce(c.country, '??'), count(c.id) from public.clicks c
    where c.created_at between p_from and p_to group by 1 order by 2 desc limit 15;
  elsif p_dim = 'referrer' then
    return query
    select coalesce(nullif(c.referrer, ''), 'direto'), count(c.id) from public.clicks c
    where c.created_at between p_from and p_to group by 1 order by 2 desc limit 15;
  else
    raise exception 'invalid dimension';
  end if;
end $$;

create or replace function public.product_click_counts()
returns table(product_id uuid, clicks bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.assert_admin();
  return query select c.product_id, count(*) from public.clicks c group by c.product_id;
end $$;

revoke execute on function public.clicks_by_day, public.top_products, public.clicks_breakdown, public.product_click_counts from anon;
