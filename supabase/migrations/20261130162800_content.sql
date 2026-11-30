create table public.site_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.site_admins enable row level security;
revoke all on public.site_admins from anon, authenticated;
grant select on public.site_admins to authenticated;
create policy "Read own authorization" on public.site_admins
  for select to authenticated using (user_id = (select auth.uid()));

create table public.site_content (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('settings','procedure','article','gallery','review','instagram','faq','profile')),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 100),
  title text not null check (length(title) between 1 and 150),
  summary text not null default '' check (length(summary) <= 400),
  body text not null default '' check (length(body) <= 40000),
  category text not null default '' check (length(category) <= 100),
  image_path text check (image_path ~ '^[a-f0-9-]{36}\.(webp|jpg|png|avif)$'),
  image_alt text not null default '' check (length(image_alt) <= 250),
  external_url text not null default '' check (length(external_url) <= 500),
  seo_title text not null default '' check (length(seo_title) <= 120),
  seo_description text not null default '' check (length(seo_description) <= 300),
  published boolean not null default false,
  sort_order integer not null default 0,
  details jsonb not null default '{}'::jsonb check (jsonb_typeof(details) = 'object'),
  unique (kind, slug),
  check (not published or image_path is null or length(btrim(image_alt)) > 0),
  check (kind <> 'settings' or slug = 'site')
);
create index site_content_public on public.site_content (kind, sort_order) where published;
create index site_content_media on public.site_content (image_path) where published and image_path is not null;
alter table public.site_content enable row level security;
revoke all on public.site_content from anon, authenticated;
grant select on public.site_content to anon, authenticated;
grant insert, update, delete on public.site_content to authenticated;
create policy "Read published content" on public.site_content for select to anon, authenticated using (published);
create policy "Manage content as administrator" on public.site_content for all to authenticated
  using (exists (select 1 from public.site_admins where user_id = (select auth.uid())))
  with check (exists (select 1 from public.site_admins where user_id = (select auth.uid())));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-media','site-media',false,5242880,array['image/jpeg','image/png','image/webp','image/avif']);
create policy "Read approved site media" on storage.objects for select to anon, authenticated
  using (bucket_id = 'site-media' and exists (select 1 from public.site_content c where c.published and c.image_path = objects.name));
create policy "Read draft media as administrator" on storage.objects for select to authenticated
  using (bucket_id = 'site-media' and exists (select 1 from public.site_admins where user_id = (select auth.uid())));
create policy "Upload media as administrator" on storage.objects for insert to authenticated
  with check (bucket_id = 'site-media' and exists (select 1 from public.site_admins where user_id = (select auth.uid())));
create policy "Remove unused media as administrator" on storage.objects for delete to authenticated
  using (bucket_id = 'site-media' and exists (select 1 from public.site_admins where user_id = (select auth.uid()))
    and not exists (select 1 from public.site_content c where c.image_path = objects.name));

create table public.site_events (
  id bigint generated always as identity primary key,
  event text not null check (event in ('whatsapp','booking','procedure_view','directions','instagram')),
  created_at timestamptz not null default now()
);
create index site_events_recent on public.site_events (created_at);
alter table public.site_events enable row level security;
revoke all on public.site_events from anon, authenticated;
grant insert (event) on public.site_events to anon, authenticated;
grant select on public.site_events to authenticated;
create policy "Record anonymous event" on public.site_events for insert to anon, authenticated with check (true);
create policy "Read metrics as administrator" on public.site_events for select to authenticated
  using (exists (select 1 from public.site_admins where user_id = (select auth.uid())));
create function public.site_event_totals()
returns table (event text, total bigint)
language sql stable security invoker set search_path = ''
as $$
  select e.event, count(*) as total from public.site_events e
  where e.created_at >= now() - interval '30 days' group by e.event;
$$;
revoke all on function public.site_event_totals() from public, anon;
grant execute on function public.site_event_totals() to authenticated;
