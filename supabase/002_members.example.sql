-- Run after creating/inviting users in Authentication > Users.
-- Replace these placeholder emails; never commit real passwords or service keys.
-- Run only once for a new library. Additional members should be added to existing library.
begin;
do $$
declare lid uuid; expected int; inserted int;
begin
 select count(*) into expected from auth.users where lower(email) in ('owner@example.invalid','second@example.invalid');
 if expected <> 2 then raise exception 'Replace placeholder emails with two existing Auth users'; end if;
 insert into public.repertoriu_libraries(name) values ('Repertoriu') returning id into lid;
 insert into public.repertoriu_members(library_id,user_id)
 select lid,id from auth.users where lower(email) in ('owner@example.invalid','second@example.invalid');
 get diagnostics inserted = row_count;
 if inserted <> expected then raise exception 'Membership setup failed'; end if;
end $$;
commit;
