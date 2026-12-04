DO $$
DECLARE
  app_table TEXT;
  operation TEXT;
  missing_policies TEXT[] := ARRAY[]::TEXT[];
  unprotected_tables TEXT[];
BEGIN
  SELECT array_agg(format('%I', relation.relname))
  INTO unprotected_tables
  FROM pg_class AS relation
  JOIN pg_namespace AS schema ON schema.oid = relation.relnamespace
  WHERE schema.nspname = 'public'
    AND relation.relkind IN ('r', 'p')
    AND (NOT relation.relrowsecurity OR NOT relation.relforcerowsecurity);

  IF COALESCE(array_length(unprotected_tables, 1), 0) > 0 THEN
    RAISE EXCEPTION 'Public tables without enabled and forced RLS: %', unprotected_tables;
  END IF;

  FOREACH app_table IN ARRAY ARRAY[
    'users', 'projects', 'credit_ledger', 'assets', 'characters',
    'locations', 'scripts', 'scenes', 'takes', 'voice_lines',
    'timelines', 'subtitles', 'exports', 'job_runs', 'provider_calls',
    'user_studio_state', 'webhook_events'
  ] LOOP
    FOREACH operation IN ARRAY ARRAY['SELECT', 'INSERT', 'UPDATE', 'DELETE'] LOOP
      IF NOT EXISTS (
        SELECT 1
        FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename = app_table
          AND cmd IN ('ALL', operation)
      ) THEN
        missing_policies := array_append(missing_policies, app_table || ':' || operation);
      END IF;
    END LOOP;
  END LOOP;

  IF COALESCE(array_length(missing_policies, 1), 0) > 0 THEN
    RAISE EXCEPTION 'Missing explicit RLS operation policies: %', missing_policies;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM storage.buckets
    WHERE id = 'akuko-assets' AND public IS DISTINCT FROM FALSE
  ) THEN
    RAISE EXCEPTION 'akuko-assets must be private';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND cmd = 'SELECT'
      AND 'public' = ANY(roles)
  ) THEN
    RAISE EXCEPTION 'Public storage.objects SELECT policy remains';
  END IF;
END;
$$;

BEGIN;

INSERT INTO public.users (id, email)
VALUES
  ('f0000000-0000-4000-8000-000000000001', 'rls-user-a@example.test'),
  ('f0000000-0000-4000-8000-000000000002', 'rls-user-b@example.test')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.projects (id, user_id, name)
VALUES (
  'f0000000-0000-4000-8000-000000000003',
  'f0000000-0000-4000-8000-000000000002',
  'RLS user B private project'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.user_studio_state (user_id, state)
VALUES (
  'f0000000-0000-4000-8000-000000000002',
  '{"users":[],"projects":[],"credit_ledger":[],"characters":[],"assets":[],"scenes":[],"scripts":[],"takes":[],"timelines":[],"subtitles":[],"exports":[],"processedWebhooks":[]}'
)
ON CONFLICT (user_id) DO NOTHING;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'f0000000-0000-4000-8000-000000000001', TRUE);

DO $$
DECLARE
  affected_rows INTEGER;
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.projects
    WHERE id = 'f0000000-0000-4000-8000-000000000003'
  ) THEN
    RAISE EXCEPTION 'User A can read User B project data';
  END IF;

  UPDATE public.projects
  SET name = 'modified by user A'
  WHERE id = 'f0000000-0000-4000-8000-000000000003';
  GET DIAGNOSTICS affected_rows = ROW_COUNT;
  IF affected_rows <> 0 THEN
    RAISE EXCEPTION 'User A can update User B project data';
  END IF;

  DELETE FROM public.projects
  WHERE id = 'f0000000-0000-4000-8000-000000000003';
  GET DIAGNOSTICS affected_rows = ROW_COUNT;
  IF affected_rows <> 0 THEN
    RAISE EXCEPTION 'User A can delete User B project data';
  END IF;

  BEGIN
    INSERT INTO public.projects (id, user_id, name)
    VALUES (
      'f0000000-0000-4000-8000-000000000004',
      'f0000000-0000-4000-8000-000000000002',
      'forged foreign project'
    );
    RAISE EXCEPTION 'User A can insert a project for User B';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  IF EXISTS (
    SELECT 1 FROM public.user_studio_state
    WHERE user_id = 'f0000000-0000-4000-8000-000000000002'
  ) THEN
    RAISE EXCEPTION 'User A can read User B studio state';
  END IF;
END;
$$;

ROLLBACK;
