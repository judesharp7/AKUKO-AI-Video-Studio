-- Restrict customer media to its owner and enforce RLS on every application table.
UPDATE storage.buckets
SET public = FALSE
WHERE id = 'akuko-assets';

DROP POLICY IF EXISTS "Users upload own assets" ON storage.objects;
CREATE POLICY "Users upload own assets"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'akuko-assets'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR (
      (storage.foldername(name))[1] = 'users'
      AND (storage.foldername(name))[2] = auth.uid()::text
    )
  )
);

DROP POLICY IF EXISTS "Users update own assets" ON storage.objects;
CREATE POLICY "Users update own assets"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'akuko-assets'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR (
      (storage.foldername(name))[1] = 'users'
      AND (storage.foldername(name))[2] = auth.uid()::text
    )
  )
)
WITH CHECK (
  bucket_id = 'akuko-assets'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR (
      (storage.foldername(name))[1] = 'users'
      AND (storage.foldername(name))[2] = auth.uid()::text
    )
  )
);

DROP POLICY IF EXISTS "Users delete own assets" ON storage.objects;
CREATE POLICY "Users delete own assets"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'akuko-assets'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR (
      (storage.foldername(name))[1] = 'users'
      AND (storage.foldername(name))[2] = auth.uid()::text
    )
  )
);

DROP POLICY IF EXISTS "Public assets are readable" ON storage.objects;
DROP POLICY IF EXISTS "Users read own assets" ON storage.objects;
CREATE POLICY "Users read own assets"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'akuko-assets'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR (
      (storage.foldername(name))[1] = 'users'
      AND (storage.foldername(name))[2] = auth.uid()::text
    )
  )
);

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users FORCE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects FORCE ROW LEVEL SECURITY;
ALTER TABLE public.credit_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_ledger FORCE ROW LEVEL SECURITY;
ALTER TABLE public.assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assets FORCE ROW LEVEL SECURITY;
ALTER TABLE public.characters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.characters FORCE ROW LEVEL SECURITY;
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.locations FORCE ROW LEVEL SECURITY;
ALTER TABLE public.scripts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scripts FORCE ROW LEVEL SECURITY;
ALTER TABLE public.scenes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scenes FORCE ROW LEVEL SECURITY;
ALTER TABLE public.takes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.takes FORCE ROW LEVEL SECURITY;
ALTER TABLE public.voice_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.voice_lines FORCE ROW LEVEL SECURITY;
ALTER TABLE public.timelines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timelines FORCE ROW LEVEL SECURITY;
ALTER TABLE public.subtitles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subtitles FORCE ROW LEVEL SECURITY;
ALTER TABLE public.exports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exports FORCE ROW LEVEL SECURITY;
ALTER TABLE public.job_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_runs FORCE ROW LEVEL SECURITY;
ALTER TABLE public.provider_calls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.provider_calls FORCE ROW LEVEL SECURITY;

DO $$
DECLARE
  policy_record RECORD;
BEGIN
  FOR policy_record IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN (
        'users', 'projects', 'credit_ledger', 'assets', 'characters',
        'locations', 'scripts', 'scenes', 'takes', 'voice_lines',
        'timelines', 'subtitles', 'exports', 'job_runs', 'provider_calls'
      )
  LOOP
    EXECUTE format(
      'DROP POLICY IF EXISTS %I ON %I.%I',
      policy_record.policyname,
      policy_record.schemaname,
      policy_record.tablename
    );
  END LOOP;
END;
$$;

CREATE POLICY users_select_owner ON public.users
FOR SELECT TO authenticated USING (id = auth.uid());
CREATE POLICY users_deny_insert ON public.users
FOR INSERT TO authenticated WITH CHECK (FALSE);
CREATE POLICY users_deny_update ON public.users
FOR UPDATE TO authenticated USING (FALSE) WITH CHECK (FALSE);
CREATE POLICY users_deny_delete ON public.users
FOR DELETE TO authenticated USING (FALSE);

CREATE POLICY projects_select_owner ON public.projects
FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY projects_insert_owner ON public.projects
FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY projects_update_owner ON public.projects
FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY projects_delete_owner ON public.projects
FOR DELETE TO authenticated USING (user_id = auth.uid());

CREATE POLICY credit_ledger_select_owner ON public.credit_ledger
FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY credit_ledger_deny_insert ON public.credit_ledger
FOR INSERT TO authenticated WITH CHECK (FALSE);
CREATE POLICY credit_ledger_deny_update ON public.credit_ledger
FOR UPDATE TO authenticated USING (FALSE) WITH CHECK (FALSE);
CREATE POLICY credit_ledger_deny_delete ON public.credit_ledger
FOR DELETE TO authenticated USING (FALSE);

CREATE POLICY assets_select_owner ON public.assets
FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY assets_insert_owner ON public.assets
FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY assets_update_owner ON public.assets
FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY assets_delete_owner ON public.assets
FOR DELETE TO authenticated USING (user_id = auth.uid());

CREATE POLICY characters_select_owner ON public.characters
FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY characters_insert_owner ON public.characters
FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY characters_update_owner ON public.characters
FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY characters_delete_owner ON public.characters
FOR DELETE TO authenticated USING (user_id = auth.uid());

CREATE POLICY locations_select_owner ON public.locations
FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = auth.uid())
);
CREATE POLICY locations_insert_owner ON public.locations
FOR INSERT TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = auth.uid())
);
CREATE POLICY locations_update_owner ON public.locations
FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = auth.uid()));
CREATE POLICY locations_delete_owner ON public.locations
FOR DELETE TO authenticated USING (
  EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = auth.uid())
);

CREATE POLICY scripts_select_owner ON public.scripts
FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = auth.uid())
);
CREATE POLICY scripts_insert_owner ON public.scripts
FOR INSERT TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = auth.uid())
);
CREATE POLICY scripts_update_owner ON public.scripts
FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = auth.uid()));
CREATE POLICY scripts_delete_owner ON public.scripts
FOR DELETE TO authenticated USING (
  EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = auth.uid())
);

CREATE POLICY scenes_select_owner ON public.scenes
FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = auth.uid())
);
CREATE POLICY scenes_insert_owner ON public.scenes
FOR INSERT TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = auth.uid())
);
CREATE POLICY scenes_update_owner ON public.scenes
FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = auth.uid()));
CREATE POLICY scenes_delete_owner ON public.scenes
FOR DELETE TO authenticated USING (
  EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = auth.uid())
);

CREATE POLICY takes_select_owner ON public.takes
FOR SELECT TO authenticated USING (
  EXISTS (
    SELECT 1 FROM public.scenes s
    JOIN public.projects p ON p.id = s.project_id
    WHERE s.id = scene_id AND p.user_id = auth.uid()
  )
);
CREATE POLICY takes_insert_owner ON public.takes
FOR INSERT TO authenticated WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.scenes s
    JOIN public.projects p ON p.id = s.project_id
    WHERE s.id = scene_id AND p.user_id = auth.uid()
  )
);
CREATE POLICY takes_update_owner ON public.takes
FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.scenes s
    JOIN public.projects p ON p.id = s.project_id
    WHERE s.id = scene_id AND p.user_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.scenes s
    JOIN public.projects p ON p.id = s.project_id
    WHERE s.id = scene_id AND p.user_id = auth.uid()
  )
);
CREATE POLICY takes_delete_owner ON public.takes
FOR DELETE TO authenticated USING (
  EXISTS (
    SELECT 1 FROM public.scenes s
    JOIN public.projects p ON p.id = s.project_id
    WHERE s.id = scene_id AND p.user_id = auth.uid()
  )
);

CREATE POLICY voice_lines_select_owner ON public.voice_lines
FOR SELECT TO authenticated USING (
  EXISTS (
    SELECT 1 FROM public.scenes s
    JOIN public.projects p ON p.id = s.project_id
    WHERE s.id = scene_id AND p.user_id = auth.uid()
  )
);
CREATE POLICY voice_lines_insert_owner ON public.voice_lines
FOR INSERT TO authenticated WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.scenes s
    JOIN public.projects p ON p.id = s.project_id
    WHERE s.id = scene_id AND p.user_id = auth.uid()
  )
);
CREATE POLICY voice_lines_update_owner ON public.voice_lines
FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.scenes s
    JOIN public.projects p ON p.id = s.project_id
    WHERE s.id = scene_id AND p.user_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.scenes s
    JOIN public.projects p ON p.id = s.project_id
    WHERE s.id = scene_id AND p.user_id = auth.uid()
  )
);
CREATE POLICY voice_lines_delete_owner ON public.voice_lines
FOR DELETE TO authenticated USING (
  EXISTS (
    SELECT 1 FROM public.scenes s
    JOIN public.projects p ON p.id = s.project_id
    WHERE s.id = scene_id AND p.user_id = auth.uid()
  )
);

CREATE POLICY timelines_select_owner ON public.timelines
FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = auth.uid())
);
CREATE POLICY timelines_insert_owner ON public.timelines
FOR INSERT TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = auth.uid())
);
CREATE POLICY timelines_update_owner ON public.timelines
FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = auth.uid()));
CREATE POLICY timelines_delete_owner ON public.timelines
FOR DELETE TO authenticated USING (
  EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = auth.uid())
);

CREATE POLICY subtitles_select_owner ON public.subtitles
FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = auth.uid())
);
CREATE POLICY subtitles_insert_owner ON public.subtitles
FOR INSERT TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = auth.uid())
);
CREATE POLICY subtitles_update_owner ON public.subtitles
FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = auth.uid()));
CREATE POLICY subtitles_delete_owner ON public.subtitles
FOR DELETE TO authenticated USING (
  EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = auth.uid())
);

CREATE POLICY exports_select_owner ON public.exports
FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = auth.uid())
);
CREATE POLICY exports_insert_owner ON public.exports
FOR INSERT TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = auth.uid())
);
CREATE POLICY exports_update_owner ON public.exports
FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = auth.uid()));
CREATE POLICY exports_delete_owner ON public.exports
FOR DELETE TO authenticated USING (
  EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = auth.uid())
);

CREATE POLICY job_runs_select_owner ON public.job_runs
FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = auth.uid())
);
CREATE POLICY job_runs_deny_insert ON public.job_runs
FOR INSERT TO authenticated WITH CHECK (FALSE);
CREATE POLICY job_runs_deny_update ON public.job_runs
FOR UPDATE TO authenticated USING (FALSE) WITH CHECK (FALSE);
CREATE POLICY job_runs_deny_delete ON public.job_runs
FOR DELETE TO authenticated USING (FALSE);

CREATE POLICY provider_calls_select_owner ON public.provider_calls
FOR SELECT TO authenticated USING (
  EXISTS (
    SELECT 1
    FROM public.takes t
    JOIN public.scenes s ON s.id = t.scene_id
    JOIN public.projects p ON p.id = s.project_id
    WHERE t.id = take_id AND p.user_id = auth.uid()
  )
  OR EXISTS (
    SELECT 1
    FROM public.job_runs j
    JOIN public.projects p ON p.id = j.project_id
    WHERE j.id = job_run_id AND p.user_id = auth.uid()
  )
);
CREATE POLICY provider_calls_deny_insert ON public.provider_calls
FOR INSERT TO authenticated WITH CHECK (FALSE);
CREATE POLICY provider_calls_deny_update ON public.provider_calls
FOR UPDATE TO authenticated USING (FALSE) WITH CHECK (FALSE);
CREATE POLICY provider_calls_deny_delete ON public.provider_calls
FOR DELETE TO authenticated USING (FALSE);

REVOKE ALL ON public.users, public.credit_ledger, public.job_runs, public.provider_calls
FROM anon, authenticated;
GRANT SELECT ON public.users, public.credit_ledger, public.job_runs, public.provider_calls
TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.projects, public.assets, public.characters, public.locations,
  public.scripts, public.scenes, public.takes, public.voice_lines,
  public.timelines, public.subtitles, public.exports
TO authenticated;
