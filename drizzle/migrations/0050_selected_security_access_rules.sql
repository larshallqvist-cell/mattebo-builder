ALTER POLICY "Own procent attempts or admin reads all" ON public.procent_attempts USING (((SELECT public.has_role((SELECT auth.uid()), 'admin')) OR (user_id = (SELECT auth.uid()) AND EXISTS (SELECT 1 FROM public.access_requests ar WHERE ar.user_id = (SELECT auth.uid()) AND ar.status = 'approved'))));
ALTER POLICY "Own visits or admin overview" ON public.student_visits USING (((SELECT public.has_role((SELECT auth.uid()), 'admin')) OR (user_id = (SELECT auth.uid()) AND EXISTS (SELECT 1 FROM public.access_requests ar WHERE ar.user_id = (SELECT auth.uid()) AND ar.status = 'approved'))));
ALTER POLICY "Own algebra attempts or admin reads all" ON public.algebra_attempts USING (((SELECT public.has_role((SELECT auth.uid()), 'admin')) OR (user_id = (SELECT auth.uid()) AND EXISTS (SELECT 1 FROM public.access_requests ar WHERE ar.user_id = (SELECT auth.uid()) AND ar.status = 'approved'))));
ALTER POLICY "Own geometrigymmet progress or admin reads all" ON public.geometrigymmet_progress USING (((SELECT public.has_role((SELECT auth.uid()), 'admin')) OR (user_id = (SELECT auth.uid()) AND EXISTS (SELECT 1 FROM public.access_requests ar WHERE ar.user_id = (SELECT auth.uid()) AND ar.status = 'approved'))));
ALTER POLICY "Own brak attempts or admin reads all" ON public.brak_attempts USING (((SELECT public.has_role((SELECT auth.uid()), 'admin')) OR (user_id = (SELECT auth.uid()) AND EXISTS (SELECT 1 FROM public.access_requests ar WHERE ar.user_id = (SELECT auth.uid()) AND ar.status = 'approved'))));
ALTER POLICY "Users can read own response" ON public.survey_responses USING (((SELECT public.has_role((SELECT auth.uid()), 'admin')) OR (user_id = (SELECT auth.uid()) AND EXISTS (SELECT 1 FROM public.access_requests ar WHERE ar.user_id = (SELECT auth.uid()) AND ar.status = 'approved'))));
ALTER POLICY "Own sannolikhet progress or admin reads all" ON public.sannolikhet_progress USING (((SELECT public.has_role((SELECT auth.uid()), 'admin')) OR (user_id = (SELECT auth.uid()) AND EXISTS (SELECT 1 FROM public.access_requests ar WHERE ar.user_id = (SELECT auth.uid()) AND ar.status = 'approved'))));
DO $$ BEGIN
 IF EXISTS (SELECT 1 FROM pg_policies WHERE roles && ARRAY['public','anon']::name[] AND concat(qual,' ',with_check) ~ '(^|[^A-Za-z0-9_.]|public\.)has_role\(') THEN
 RAISE EXCEPTION 'Anonymous policy still uses has_role'; END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;
CREATE OR REPLACE FUNCTION public.fill_missing_classes() RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$ BEGIN
 IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE = '42501'; END IF;
 -- Legacy callers cannot assign classes from student-controlled activity.
 RETURN 0;
END $$;
COMMENT ON FUNCTION public.fill_missing_classes() IS 'DEPRECATED: class assignments require explicit teacher selection; never infer from student activity.';
CREATE OR REPLACE FUNCTION public.assign_class_on_approval() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$ BEGIN RETURN NEW; END $$;
COMMENT ON FUNCTION public.assign_class_on_approval() IS 'DEPRECATED: approval does not infer a class from student activity.';