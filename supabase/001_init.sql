-- Run once in a new, dedicated Supabase project, as project owner.
-- Authentication users are invited by the owner; public signups must be disabled.
begin;
create table public.repertoriu_libraries (
 id uuid primary key default gen_random_uuid(),
 name text not null,
 revision bigint not null default 0 check (revision >= 0),
 document jsonb not null default '{"schema":2,"next":1,"songs":[],"programs":[],"performances":[],"audio":[]}'::jsonb,
 updated_at timestamptz not null default now(),
 check (jsonb_typeof(document) = 'object')
);
create table public.repertoriu_members (
 library_id uuid not null references public.repertoriu_libraries(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 primary key(library_id,user_id),
 unique(user_id)
);
alter table public.repertoriu_libraries enable row level security;
alter table public.repertoriu_members enable row level security;
revoke all on public.repertoriu_libraries, public.repertoriu_members from anon, authenticated;
grant select on public.repertoriu_libraries, public.repertoriu_members to authenticated;
grant update (document, revision, updated_at) on public.repertoriu_libraries to authenticated;
create policy repertoriu_own_membership on public.repertoriu_members for select to authenticated using (user_id = (select auth.uid()));
create policy repertoriu_library_read on public.repertoriu_libraries for select to authenticated using (
 exists(select 1 from public.repertoriu_members m where m.library_id=id and m.user_id=(select auth.uid())));
create policy repertoriu_library_write on public.repertoriu_libraries for update to authenticated using (
 exists(select 1 from public.repertoriu_members m where m.library_id=id and m.user_id=(select auth.uid())))
 with check (exists(select 1 from public.repertoriu_members m where m.library_id=id and m.user_id=(select auth.uid())));

-- Enforce shape and revision progression even when calling the table REST endpoint.
create function public.repertoriu_validate_update() returns trigger language plpgsql
set search_path = '' as $$
begin
 if new.id <> old.id or new.name <> old.name or new.revision <> old.revision+1 then raise exception 'Invalid revision or library'; end if;
 if jsonb_typeof(new.document) is distinct from 'object'
    or new.document->>'schema' is distinct from '2'
    or jsonb_typeof(new.document->'next') is distinct from 'number'
    or jsonb_typeof(new.document->'songs') is distinct from 'array'
    or jsonb_typeof(new.document->'programs') is distinct from 'array'
    or jsonb_typeof(new.document->'performances') is distinct from 'array'
    or jsonb_typeof(new.document->'audio') is distinct from 'array'
    or pg_column_size(new.document) > 8388608 then
    raise exception 'Invalid document or library exceeds 8 MiB metadata limit';
 end if;
 new.updated_at = now(); return new;
end $$;
create trigger repertoriu_validate before update on public.repertoriu_libraries for each row execute function public.repertoriu_validate_update();

create function public.repertoriu_library()
 returns table(library_id uuid,revision bigint,document jsonb)
 language sql stable security invoker set search_path = '' as $$
 select l.id,l.revision,l.document from public.repertoriu_libraries l
 where exists(select 1 from public.repertoriu_members m where m.library_id=l.id and m.user_id=(select auth.uid()))
 $$;
create function public.repertoriu_commit(p_library uuid,p_revision bigint,p_document jsonb)
 returns boolean language plpgsql security invoker set search_path = '' as $$
 declare n integer;
 begin
  update public.repertoriu_libraries set document=p_document, revision=revision+1,updated_at=now()
   where id=p_library and revision=p_revision;
  get diagnostics n = row_count; return n=1;
 end $$;
revoke all on function public.repertoriu_library() from public,anon;
revoke all on function public.repertoriu_commit(uuid,bigint,jsonb) from public,anon;
grant execute on function public.repertoriu_library() to authenticated;
grant execute on function public.repertoriu_commit(uuid,bigint,jsonb) to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values ('repertoriu-audio','repertoriu-audio',false,26214400,
 array['audio/mpeg','audio/mp4','audio/x-m4a','audio/aac','audio/wav','audio/x-wav','audio/webm','audio/ogg','audio/flac','audio/x-flac','audio/3gpp','audio/m4a','audio/vnd.wave','audio/mp3','audio/aiff','audio/x-aiff','video/mp4','video/webm','application/ogg'])
 on conflict(id) do nothing;
create policy repertoriu_audio_read on storage.objects for select to authenticated
 using (bucket_id='repertoriu-audio' and exists(
 select 1 from public.repertoriu_members m where m.user_id=(select auth.uid())
 and m.library_id::text=(storage.foldername(name))[1]));
create policy repertoriu_audio_insert on storage.objects for insert to authenticated
 with check (bucket_id='repertoriu-audio' and array_length(storage.foldername(name),1)=1
 and storage.filename(name) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
 and exists(select 1 from public.repertoriu_members m where m.user_id=(select auth.uid())
 and m.library_id::text=(storage.foldername(name))[1]));
-- No authenticated update/delete policy for binary objects: immutable uploads.
-- Archived attachments remain recoverable; owner can remove confirmed orphans manually.
commit;
