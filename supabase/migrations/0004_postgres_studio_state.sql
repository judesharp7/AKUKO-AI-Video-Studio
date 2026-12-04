-- Persist the existing API data model in Postgres, partitioned by authenticated owner.
CREATE TABLE IF NOT EXISTS public.user_studio_state (
  user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  state JSONB NOT NULL,
  revision BIGINT NOT NULL DEFAULT 1 CHECK (revision > 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT user_studio_state_object CHECK (jsonb_typeof(state) = 'object')
);

ALTER TABLE public.user_studio_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_studio_state FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS user_studio_state_select_owner ON public.user_studio_state;
DROP POLICY IF EXISTS user_studio_state_deny_insert ON public.user_studio_state;
DROP POLICY IF EXISTS user_studio_state_deny_update ON public.user_studio_state;
DROP POLICY IF EXISTS user_studio_state_deny_delete ON public.user_studio_state;
CREATE POLICY user_studio_state_select_owner ON public.user_studio_state
FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY user_studio_state_deny_insert ON public.user_studio_state
FOR INSERT TO authenticated WITH CHECK (FALSE);
CREATE POLICY user_studio_state_deny_update ON public.user_studio_state
FOR UPDATE TO authenticated USING (FALSE) WITH CHECK (FALSE);
CREATE POLICY user_studio_state_deny_delete ON public.user_studio_state
FOR DELETE TO authenticated USING (FALSE);

REVOKE ALL ON public.user_studio_state FROM anon, authenticated;
GRANT SELECT ON public.user_studio_state TO authenticated;
GRANT ALL ON public.user_studio_state TO service_role;

CREATE OR REPLACE FUNCTION public.save_user_studio_state(
  p_user_id UUID,
  p_state JSONB,
  p_expected_revision BIGINT
)
RETURNS BIGINT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  saved_revision BIGINT;
BEGIN
  IF p_user_id IS NULL OR jsonb_typeof(p_state) <> 'object' THEN
    RAISE EXCEPTION 'Invalid studio state' USING ERRCODE = '22023';
  END IF;

  IF jsonb_typeof(p_state->'users') IS DISTINCT FROM 'array'
     OR jsonb_typeof(p_state->'projects') IS DISTINCT FROM 'array'
     OR jsonb_typeof(p_state->'credit_ledger') IS DISTINCT FROM 'array'
     OR jsonb_typeof(p_state->'characters') IS DISTINCT FROM 'array'
     OR jsonb_typeof(p_state->'assets') IS DISTINCT FROM 'array'
     OR jsonb_typeof(p_state->'scenes') IS DISTINCT FROM 'array'
     OR jsonb_typeof(p_state->'scripts') IS DISTINCT FROM 'array'
     OR jsonb_typeof(p_state->'takes') IS DISTINCT FROM 'array'
     OR jsonb_typeof(p_state->'timelines') IS DISTINCT FROM 'array'
     OR jsonb_typeof(p_state->'subtitles') IS DISTINCT FROM 'array'
     OR jsonb_typeof(p_state->'exports') IS DISTINCT FROM 'array'
     OR jsonb_typeof(p_state->'processedWebhooks') IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION 'Invalid studio state shape' USING ERRCODE = '22023';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_state->'users') AS item(value)
    WHERE value->>'id' = p_user_id::TEXT
  ) OR EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_state->'users') AS item(value)
    WHERE value->>'id' IS DISTINCT FROM p_user_id::TEXT
  ) OR EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_state->'projects') AS item(value)
    WHERE value->>'user_id' IS DISTINCT FROM p_user_id::TEXT
  ) OR EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_state->'characters') AS item(value)
    WHERE value->>'user_id' IS DISTINCT FROM p_user_id::TEXT
  ) OR EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_state->'assets') AS item(value)
    WHERE value->>'user_id' IS DISTINCT FROM p_user_id::TEXT
  ) OR EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_state->'credit_ledger') AS item(value)
    WHERE value->>'user_id' IS DISTINCT FROM p_user_id::TEXT
  ) OR EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_state->'scenes') AS child(value)
    WHERE NOT EXISTS (
      SELECT 1
      FROM jsonb_array_elements(p_state->'projects') AS parent(value)
      WHERE parent.value->>'id' = child.value->>'project_id'
        AND parent.value->>'user_id' = p_user_id::TEXT
    )
  ) OR EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_state->'scripts') AS child(value)
    WHERE NOT EXISTS (
      SELECT 1 FROM jsonb_array_elements(p_state->'projects') AS parent(value)
      WHERE parent.value->>'id' = child.value->>'project_id'
        AND parent.value->>'user_id' = p_user_id::TEXT
    )
  ) OR EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_state->'timelines') AS child(value)
    WHERE NOT EXISTS (
      SELECT 1 FROM jsonb_array_elements(p_state->'projects') AS parent(value)
      WHERE parent.value->>'id' = child.value->>'project_id'
        AND parent.value->>'user_id' = p_user_id::TEXT
    )
  ) OR EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_state->'subtitles') AS child(value)
    WHERE NOT EXISTS (
      SELECT 1 FROM jsonb_array_elements(p_state->'projects') AS parent(value)
      WHERE parent.value->>'id' = child.value->>'project_id'
        AND parent.value->>'user_id' = p_user_id::TEXT
    )
  ) OR EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_state->'exports') AS child(value)
    WHERE NOT EXISTS (
      SELECT 1 FROM jsonb_array_elements(p_state->'projects') AS parent(value)
      WHERE parent.value->>'id' = child.value->>'project_id'
        AND parent.value->>'user_id' = p_user_id::TEXT
    )
  ) OR EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_state->'takes') AS take(value)
    WHERE NOT EXISTS (
      SELECT 1
      FROM jsonb_array_elements(p_state->'scenes') AS scene(value)
      WHERE scene.value->>'id' = take.value->>'scene_id'
    )
  ) THEN
    RAISE EXCEPTION 'Studio state contains records outside its owner scope'
      USING ERRCODE = '42501';
  END IF;

  IF p_expected_revision IS NULL THEN
    INSERT INTO public.user_studio_state (user_id, state, revision, updated_at)
    VALUES (p_user_id, p_state, 1, NOW())
    ON CONFLICT (user_id) DO NOTHING
    RETURNING revision INTO saved_revision;
  ELSE
    UPDATE public.user_studio_state
    SET state = p_state,
        revision = revision + 1,
        updated_at = NOW()
    WHERE user_id = p_user_id
      AND revision = p_expected_revision
    RETURNING revision INTO saved_revision;
  END IF;

  IF saved_revision IS NULL THEN
    RAISE EXCEPTION 'Studio state revision conflict' USING ERRCODE = '40001';
  END IF;

  RETURN saved_revision;
END;
$$;

REVOKE ALL ON FUNCTION public.save_user_studio_state(UUID, JSONB, BIGINT)
FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_user_studio_state(UUID, JSONB, BIGINT)
TO service_role;

CREATE TABLE IF NOT EXISTS public.webhook_events (
  provider TEXT NOT NULL,
  event_id TEXT NOT NULL,
  event_kind TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (provider, event_id)
);

ALTER TABLE public.webhook_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhook_events FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS webhook_events_deny_select ON public.webhook_events;
DROP POLICY IF EXISTS webhook_events_deny_insert ON public.webhook_events;
DROP POLICY IF EXISTS webhook_events_deny_update ON public.webhook_events;
DROP POLICY IF EXISTS webhook_events_deny_delete ON public.webhook_events;
CREATE POLICY webhook_events_deny_select ON public.webhook_events
FOR SELECT TO authenticated USING (FALSE);
CREATE POLICY webhook_events_deny_insert ON public.webhook_events
FOR INSERT TO authenticated WITH CHECK (FALSE);
CREATE POLICY webhook_events_deny_update ON public.webhook_events
FOR UPDATE TO authenticated USING (FALSE) WITH CHECK (FALSE);
CREATE POLICY webhook_events_deny_delete ON public.webhook_events
FOR DELETE TO authenticated USING (FALSE);

REVOKE ALL ON public.webhook_events FROM anon, authenticated;
GRANT ALL ON public.webhook_events TO service_role;

CREATE OR REPLACE FUNCTION public.apply_provider_webhook(
  p_provider TEXT,
  p_event_id TEXT,
  p_provider_job_id TEXT,
  p_status TEXT,
  p_output_url TEXT
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  matched_rows INTEGER;
  target_user_id UUID;
  current_state JSONB;
  current_revision BIGINT;
  updated_state JSONB;
BEGIN
  IF p_provider !~ '^[a-z0-9-]{1,40}$'
     OR p_event_id IS NULL OR length(p_event_id) = 0 OR length(p_event_id) > 200
     OR p_provider_job_id IS NULL OR length(p_provider_job_id) = 0 OR length(p_provider_job_id) > 200
     OR p_status NOT IN ('complete', 'failed', 'blocked') THEN
    RAISE EXCEPTION 'Invalid provider event' USING ERRCODE = '22023';
  END IF;

  SELECT COUNT(*)
  INTO matched_rows
  FROM public.user_studio_state AS stored
  CROSS JOIN LATERAL jsonb_array_elements(stored.state->'takes') AS take(value)
  WHERE take.value->>'provider' = p_provider
    AND take.value->>'provider_job_id' = p_provider_job_id;

  IF matched_rows = 0 THEN
    RETURN 'not_found';
  ELSIF matched_rows > 1 THEN
    RAISE EXCEPTION 'Provider job is not unique' USING ERRCODE = '23505';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.webhook_events
    WHERE provider = p_provider AND event_id = p_event_id
  ) THEN
    RETURN 'duplicate';
  END IF;

  SELECT stored.user_id, stored.state, stored.revision
  INTO target_user_id, current_state, current_revision
  FROM public.user_studio_state AS stored
  CROSS JOIN LATERAL jsonb_array_elements(stored.state->'takes') AS take(value)
  WHERE take.value->>'provider' = p_provider
    AND take.value->>'provider_job_id' = p_provider_job_id
  LIMIT 1;

  SELECT jsonb_agg(
    CASE
      WHEN take.value->>'provider' = p_provider
       AND take.value->>'provider_job_id' = p_provider_job_id
      THEN take.value
        || jsonb_build_object('status', p_status, 'completed_at', NOW())
        || CASE
             WHEN p_output_url IS NULL THEN '{}'::JSONB
             ELSE jsonb_build_object('output_url', p_output_url)
           END
      ELSE take.value
    END
  )
  INTO updated_state
  FROM jsonb_array_elements(current_state->'takes') AS take(value);

  INSERT INTO public.webhook_events (provider, event_id, event_kind)
  VALUES (p_provider, p_event_id, 'provider')
  ON CONFLICT (provider, event_id) DO NOTHING;

  IF NOT FOUND THEN
    RETURN 'duplicate';
  END IF;

  UPDATE public.user_studio_state
  SET state = jsonb_set(current_state, '{takes}', COALESCE(updated_state, '[]'::JSONB), TRUE),
      revision = revision + 1,
      updated_at = NOW()
  WHERE user_id = target_user_id
    AND revision = current_revision;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Studio state revision conflict' USING ERRCODE = '40001';
  END IF;

  RETURN 'received';
END;
$$;

REVOKE ALL ON FUNCTION public.apply_provider_webhook(TEXT, TEXT, TEXT, TEXT, TEXT)
FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_provider_webhook(TEXT, TEXT, TEXT, TEXT, TEXT)
TO service_role;
