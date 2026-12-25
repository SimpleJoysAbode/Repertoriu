-- Read-only inspection after 001_init.sql and membership setup. Does not replace testing actual users.
select relname,relrowsecurity from pg_class where oid in ('public.repertoriu_libraries'::regclass,'public.repertoriu_members'::regclass);
select schemaname,tablename,policyname,roles,cmd from pg_policies where policyname like 'repertoriu_%' order by tablename,policyname;
select id,public,file_size_limit from storage.buckets where id='repertoriu-audio';
select l.id,l.name,l.revision,count(m.user_id) as members from public.repertoriu_libraries l left join public.repertoriu_members m on m.library_id=l.id group by l.id,l.name,l.revision;
select has_table_privilege('anon','public.repertoriu_libraries','SELECT') as anon_can_read,has_function_privilege('anon','public.repertoriu_library()','EXECUTE') as anon_can_rpc;
