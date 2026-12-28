-- Two-user RLS isolation tests for public.learning_activity and
-- public.saved_music_items (project etshzvthawsdokvesgos).
--
-- SAFETY: everything runs inside a single transaction that ends in
-- ROLLBACK. The two "users" are synthetic auth.users rows created and
-- discarded by the transaction, and all data rows use fixed test UUIDs.
-- Running this file creates, changes and deletes NOTHING permanently.
-- Expected errors are caught per-assertion; any failed assertion raises
-- an exception and aborts the run instead of printing PASS.
--
-- Run as the postgres/migration role, e.g.:
--   psql "$DATABASE_URL" -f supabase/tests/rls_isolation_test.sql
-- or paste the whole file into the Supabase SQL Editor.
-- Requires SELECT/INSERT on auth.users for the seed section (migration
-- role only — never run this as anon/authenticated).

begin;

-- ---------------------------------------------------------------------
-- Seed: two synthetic users and one row per user per table.
-- user A: 11111111-1111-4111-8111-111111111111
-- user B: 22222222-2222-4222-8222-222222222222
-- ---------------------------------------------------------------------
insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at)
values
  ('11111111-1111-4111-8111-111111111111', 'authenticated', 'authenticated',
   'rls-test-a@example.invalid', '', now()),
  ('22222222-2222-4222-8222-222222222222', 'authenticated', 'authenticated',
   'rls-test-b@example.invalid', '', now());

insert into public.learning_activity (id, user_id, activity_type, source, title)
values
  ('a1111111-1111-4111-8111-111111111111',
   '11111111-1111-4111-8111-111111111111', 'tool_used', 'rls-test', 'RLS test A'),
  ('a2222222-2222-4222-8222-222222222222',
   '22222222-2222-4222-8222-222222222222', 'tool_used', 'rls-test', 'RLS test B');

insert into public.saved_music_items (id, user_id, item_type, title)
values
  ('b1111111-1111-4111-8111-111111111111',
   '11111111-1111-4111-8111-111111111111', 'audio', 'RLS test A'),
  ('b2222222-2222-4222-8222-222222222222',
   '22222222-2222-4222-8222-222222222222', 'video', 'RLS test B');

-- ---------------------------------------------------------------------
-- Act as user A.
-- ---------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","aud":"authenticated"}';

do $$
declare
  v_count bigint;
begin
  -- A sees exactly their own learning_activity row, and none of B's.
  select count(*) into v_count from public.learning_activity;
  if v_count <> 1 then
    raise exception 'FAIL: A sees % learning_activity rows, expected 1', v_count;
  end if;

  -- A sees exactly their own saved_music_items row.
  select count(*) into v_count from public.saved_music_items;
  if v_count <> 1 then
    raise exception 'FAIL: A sees % saved_music_items rows, expected 1', v_count;
  end if;

  -- A cannot insert a learning_activity row owned by B.
  begin
    insert into public.learning_activity (user_id, activity_type, source)
    values ('22222222-2222-4222-8222-222222222222', 'tool_used', 'rls-test');
    raise exception 'FAIL: A inserted a learning_activity row for B';
  exception when insufficient_privilege then null;
  end;

  -- A cannot insert a saved_music_items row owned by B.
  begin
    insert into public.saved_music_items (user_id, item_type, title)
    values ('22222222-2222-4222-8222-222222222222', 'audio', 'RLS test hijack');
    raise exception 'FAIL: A inserted a saved_music_items row for B';
  exception when insufficient_privilege then null;
  end;

  -- A cannot update B's saved_music_items row (invisible -> 0 rows).
  update public.saved_music_items
     set title = 'hijacked'
   where id = 'b2222222-2222-4222-8222-222222222222';
  get diagnostics v_count = row_count;
  if v_count <> 0 then
    raise exception 'FAIL: A updated % of B''s saved_music_items rows', v_count;
  end if;

  -- A cannot delete B's saved_music_items row (invisible -> 0 rows).
  delete from public.saved_music_items
   where id = 'b2222222-2222-4222-8222-222222222222';
  get diagnostics v_count = row_count;
  if v_count <> 0 then
    raise exception 'FAIL: A deleted % of B''s saved_music_items rows', v_count;
  end if;

  -- A cannot reassign their own saved_music_items row to B (WITH CHECK).
  begin
    update public.saved_music_items
       set user_id = '22222222-2222-4222-8222-222222222222'
     where id = 'b1111111-1111-4111-8111-111111111111';
    raise exception 'FAIL: A reassigned own saved_music_items row to B';
  exception when insufficient_privilege then null;
  end;

  -- Even the owner cannot UPDATE learning_activity: migration
  -- 20261227173206 grants authenticated only SELECT, INSERT there.
  begin
    update public.learning_activity
       set title = 'rewritten'
     where id = 'a1111111-1111-4111-8111-111111111111';
    raise exception 'FAIL: A updated own learning_activity row';
  exception when insufficient_privilege then null;
  end;

  -- 'video' rows are allowed (effect of migration 20261227124244).
  insert into public.saved_music_items (user_id, item_type, title)
  values ('11111111-1111-4111-8111-111111111111', 'video', 'RLS test A video');
  delete from public.saved_music_items
   where user_id = '11111111-1111-4111-8111-111111111111'
     and item_type = 'video' and title = 'RLS test A video';

  -- Unknown item_type values are rejected by the check constraint.
  begin
    insert into public.saved_music_items (user_id, item_type, title)
    values ('11111111-1111-4111-8111-111111111111', 'bogus', 'RLS test bogus');
    raise exception 'FAIL: bogus item_type was accepted';
  exception when check_violation then null;
  end;

  -- Duplicate lesson completion is rejected by the unique partial index.
  insert into public.learning_activity (user_id, activity_type, source, item_id)
  values ('11111111-1111-4111-8111-111111111111',
          'lesson_completed', 'rls-test', 'lesson-rls-test-1');
  begin
    insert into public.learning_activity (user_id, activity_type, source, item_id)
    values ('11111111-1111-4111-8111-111111111111',
            'lesson_completed', 'rls-test', 'lesson-rls-test-1');
    raise exception 'FAIL: duplicate lesson_completed was accepted';
  exception when unique_violation then null;
  end;

  raise notice 'PASS: user A isolation assertions';
end $$;

-- ---------------------------------------------------------------------
-- Act as user B.
-- ---------------------------------------------------------------------
set local role postgres;
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","aud":"authenticated"}';

do $$
declare
  v_count bigint;
begin
  select count(*) into v_count from public.learning_activity;
  if v_count <> 1 then
    raise exception 'FAIL: B sees % learning_activity rows, expected 1', v_count;
  end if;

  select count(*) into v_count from public.saved_music_items;
  if v_count <> 1 then
    raise exception 'FAIL: B sees % saved_music_items rows, expected 1', v_count;
  end if;

  begin
    insert into public.saved_music_items (user_id, item_type, title)
    values ('11111111-1111-4111-8111-111111111111', 'audio', 'RLS test hijack');
    raise exception 'FAIL: B inserted a saved_music_items row for A';
  exception when insufficient_privilege then null;
  end;

  raise notice 'PASS: user B isolation assertions';
end $$;

-- ---------------------------------------------------------------------
-- Act as anon: no grants and no policies.
-- ---------------------------------------------------------------------
set local role postgres;
set local role anon;
set local request.jwt.claims = '{}';

do $$
declare
  v_count bigint;
begin
  begin
    select count(*) into v_count from public.saved_music_items;
    raise exception 'FAIL: anon could select from saved_music_items';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into public.saved_music_items (user_id, item_type, title)
    values ('11111111-1111-4111-8111-111111111111', 'audio', 'RLS test anon');
    raise exception 'FAIL: anon inserted into saved_music_items';
  exception when insufficient_privilege then null;
  end;

  raise notice 'PASS: anon assertions';
end $$;

set local role postgres;

do $$
begin
  raise notice 'ALL RLS ISOLATION TESTS PASSED';
end $$;

rollback;
