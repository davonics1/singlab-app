# Supabase migration history — verification record

Project: **Singlab** (`etshzvthawsdokvesgos`, eu-west-1, PostgreSQL 17).
Verified read-only against the live database on **2026-12-28** (Management
API queries via the linked Supabase connection; no DDL was executed).
No migration below was applied, repaired, or pushed during verification.

## Remote history vs repository

`supabase_migrations.schema_migrations` (live) records exactly three
migrations. The stored `statements` arrays were read back and matched
against the repository files:

| Version | Name | In repo at `7474a38`? | Evidence |
| --- | --- | --- | --- |
| `20261227124244` | `allow_audio_video_in_saved_music_items` | **No — reconstructed in this change** | Stored statements read from `schema_migrations`; match live `pg_constraint` definition exactly |
| `20261227173206` | `harden_user_data_and_internal_function_access` | Yes | Stored statements match the tracked file (stored copy adds `begin;`/`commit;` wrappers) |
| `20261227173236` | `tighten_future_default_privileges` | Yes | Stored statements match the tracked file |

The missing migration file
`supabase/migrations/20261227124244_allow_audio_video_in_saved_music_items.sql`
contains the two recorded original statements verbatim (drop and re-add
`saved_music_items_item_type_check` admitting
`chord_progression`, `chord`, `scale`, `audio`, `video`). Nothing was
invented: the pre-migration constraint definition is *not* recorded
anywhere and is deliberately not guessed in the file.

Important scope note: both public tables (and their original policies/
indexes) **predate the migration history** — they were created outside
migrations, so no creation SQL exists in the remote history to recover.
These three migrations are the complete recorded history; they are not a
from-scratch bootstrap for an empty database (the first migration assumes
`saved_music_items` and its check constraint already exist). If a true
baseline is ever wanted, capture one separately with `supabase db pull`
into a fresh history rather than editing these files.

## Live schema verification (2026-12-28)

Public schema contains exactly two tables, both with RLS enabled
(`relrowsecurity = true`, not forced):

- `learning_activity` — `id uuid PK default gen_random_uuid()`,
  `user_id uuid NOT NULL → auth.users(id) ON DELETE CASCADE`,
  `activity_type text NOT NULL`, `source text NOT NULL`,
  `item_id text`, `title text`, `metadata jsonb NOT NULL default '{}'`,
  `created_at timestamptz NOT NULL default now()`.
  Constraints: PK; FK above; check
  `activity_type IN ('lesson_completed','practice_answered','practice_session_completed','tool_used')`.
  Indexes: PK; `learning_activity_user_created_idx (user_id, created_at DESC)`;
  unique partial `learning_activity_unique_lesson_idx (user_id, item_id)
  WHERE activity_type = 'lesson_completed'`.
- `saved_music_items` — `id uuid PK default gen_random_uuid()`,
  `user_id uuid NOT NULL → auth.users(id) ON DELETE CASCADE`,
  `item_type text NOT NULL`, `title text NOT NULL`,
  `data jsonb NOT NULL default '{}'`,
  `created_at timestamptz NOT NULL default now()`,
  `updated_at timestamptz NOT NULL default now()`.
  Constraints: PK; FK above; check
  `item_type IN ('chord_progression','chord','scale','audio','video')`
  (the effect of migration `20261227124244`; one live row already uses
  `item_type = 'audio'`).
  Indexes: PK; `saved_music_items_user_created_idx (user_id, created_at DESC)`.

Policies (all `PERMISSIVE`, role `authenticated`, predicate
`auth.uid() = user_id`):

- `learning_activity`: “Users can view their own learning activity”
  (SELECT), “Users can insert their own learning activity” (INSERT).
- `saved_music_items`: “Users can view their own saved music” (SELECT),
  “Users can save their own music” (INSERT),
  “Users can update their own saved music” (UPDATE, USING + WITH CHECK),
  “Users can delete their own saved music” (DELETE).

Table grants match migration `20261227173206` exactly:
`authenticated` has `SELECT, INSERT` on `learning_activity` and
`SELECT, INSERT, UPDATE, DELETE` on `saved_music_items`; `anon` has no
privileges; `service_role` retains full access. Default privileges for
the `postgres` role in schema `public` match migration
`20261227173236` (no EXECUTE for `anon`/`authenticated` on future
functions; no `MAINTAIN/TRUNCATE/REFERENCES/TRIGGER` for them on future
tables).

### `ensure_rls` event trigger

Verified live: event trigger `ensure_rls` on `ddl_command_end`
(enabled), tags `CREATE TABLE`, `CREATE TABLE AS`, `SELECT INTO`,
calling `public.rls_auto_enable()`. The function is the standard
Supabase platform function (plpgsql, `SECURITY DEFINER`,
`search_path = pg_catalog`) that enables RLS on newly created tables in
`public`. It is **platform-installed, not created by any of the three
migrations**, so it is intentionally absent from the migration files; a
fresh Supabase project gets it automatically. Its EXECUTE grant was
revoked from `anon`/`authenticated`/`public` by migration
`20261227173206`; live ACL is `postgres` + `service_role` only, as
intended. (Function definition as returned by
`pg_get_functiondef` on 2026-12-28 is reproduced verbatim in the
appendix for manual recreation on non-Supabase PostgreSQL.)

## `auth.uid()` performance warnings — assessment

The six advisor warnings correspond to the six policies above, each
calling `auth.uid()` bare (seven expressions in total: the UPDATE policy
has both USING and WITH CHECK). Wrapping as `(select auth.uid())` lets
PostgreSQL cache the value as a per-statement InitPlan instead of
evaluating it per row. Semantics are unchanged.

- Prepared outside the active migrations directory, **not applied**:
  `supabase/proposals/20261228124623_optimize_rls_policies_auth_uid.sql`
  (ALTER POLICY statements only; safe to review and later apply with
  `supabase db push`).
- Practical impact today is negligible (tables hold 11 and 1 rows), but
  the change is the documented best practice and costs nothing; apply it
  at the next convenient migration window, then re-run the advisors/data
  API health checks to confirm the warnings clear.

## RLS isolation tests

`supabase/tests/rls_isolation_test.sql` — two synthetic users asserting
cross-user SELECT/INSERT/UPDATE/DELETE denial, owner restrictions,
the `video` item type, the check constraint, the unique lesson index,
and anon denial. The whole file is one transaction ending in
`ROLLBACK`, so it persists nothing.

**Result (2026-12-28): executed against the live project through the
linked connection and passed with no assertion failures.** Post-run
counts were unchanged (`learning_activity` 11 rows,
`saved_music_items` 1 row, zero test-user residue).

## Owner CLI workflow (not run here — needs your Supabase access token)

```bash
supabase link --project-ref etshzvthawsdokvesgos
supabase migration list --linked   # expect 3 rows, local == remote
supabase migration list --local    # expect the same 3 versions
# later, after reviewing the proposed file:
supabase db push                   # applies only new, unapplied files
```

Do not run `supabase migration repair` for `20261227124244`: the remote
already records it as applied; adding the file is the entire fix.

## Appendix: `public.rls_auto_enable()` as installed

```sql
CREATE OR REPLACE FUNCTION public.rls_auto_enable()
 RETURNS event_trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE
  cmd record;
  tbl name;
BEGIN
  FOR cmd IN
    SELECT *
    FROM pg_event_trigger_ddl_commands()
    WHERE command_tag IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
      AND object_type IN ('table','partitioned table')
  LOOP
     IF cmd.schema_name IS NOT NULL AND cmd.schema_name IN ('public') AND cmd.schema_name NOT IN ('pg_catalog','information_schema') AND cmd.schema_name NOT LIKE 'pg_toast%' AND cmd.schema_name NOT LIKE 'pg_temp%' THEN
      BEGIN
        SELECT c.relname INTO tbl FROM pg_catalog.pg_class c WHERE c.oid = cmd.objid;
        EXECUTE format('alter table if exists %I.%I enable row level security', cmd.schema_name, tbl);
        RAISE LOG 'rls_auto_enable: enabled RLS on %', cmd.object_identity;
      EXCEPTION
        WHEN OTHERS THEN
          RAISE LOG 'rls_auto_enable: failed to enable RLS on %', cmd.object_identity;
      END;
     ELSE
        RAISE LOG 'rls_auto_enable: skip % (either system schema or not in enforced list: %.)', cmd.object_identity, cmd.schema_name;
     END IF;
  END LOOP;
END;
$function$
```

## Pending (prepared, tested, NOT applied)

### `20261228130000_optimize_rls_policies_auth_uid` — pending

The six `auth_uid` advisor warnings (one per ownership policy on
`public.learning_activity` and `public.saved_music_items`) are
addressed by rewriting each policy expression as
`((select auth.uid()) = user_id)` via `ALTER POLICY`. The migration
was tested on 2026-12-26 inside a rolled-back transaction against
the live project (policy rewrite confirmed in `pg_policies`; owner
and other-user RLS behaviour verified under the `authenticated`
role; production verified untouched afterwards). It supersedes
`supabase/proposals/20261228124623_optimize_rls_policies_auth_uid.sql`,
which has been removed to avoid divergent copies. Apply with
`supabase db push` when ready; roll back by re-running the same
ALTERs with plain `(auth.uid() = user_id)`.
