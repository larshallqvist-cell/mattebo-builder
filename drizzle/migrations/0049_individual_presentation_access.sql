CREATE TABLE public.presentation_access (
 user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
 enabled boolean NOT NULL DEFAULT false,
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.presentation_access TO authenticated;
GRANT ALL ON public.presentation_access TO service_role;
ALTER TABLE public.presentation_access ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners and teachers read presentation access" ON public.presentation_access FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()) OR (SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Teachers insert presentation access" ON public.presentation_access FOR INSERT TO authenticated WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Teachers update presentation access" ON public.presentation_access FOR UPDATE TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'))) WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Teachers delete presentation access" ON public.presentation_access FOR DELETE TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE FUNCTION public.can_read_presentations(p_grade integer) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT EXISTS (
 SELECT 1 FROM public.presentation_access pa
 JOIN public.profiles p ON p.id = pa.user_id
 JOIN public.access_requests ar ON ar.user_id = pa.user_id
 WHERE pa.user_id = (SELECT auth.uid()) AND pa.enabled AND ar.status = 'approved'
 AND p.class_grade = p_grade AND p_grade BETWEEN 6 AND 9
 );
$$;
REVOKE ALL ON FUNCTION public.can_read_presentations(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_read_presentations(integer) TO authenticated, service_role;
GRANT SELECT ON public.class_presentations, public.section_presentations TO authenticated;
CREATE POLICY "Permitted students read class presentations" ON public.class_presentations FOR SELECT TO authenticated USING (public.can_read_presentations(grade));
CREATE POLICY "Permitted students read section presentations" ON public.section_presentations FOR SELECT TO authenticated USING (public.can_read_presentations(grade));
CREATE FUNCTION public.can_read_presentation_file(p_path text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT EXISTS (SELECT 1 FROM public.section_presentations s WHERE s.file_path = p_path AND public.can_read_presentations(s.grade))
 OR EXISTS (SELECT 1 FROM public.class_presentations c WHERE c.file_path = p_path AND public.can_read_presentations(c.grade));
$$;
REVOKE ALL ON FUNCTION public.can_read_presentation_file(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_read_presentation_file(text) TO authenticated, service_role;
CREATE POLICY "Permitted students read assigned presentation files" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'class-presentations' AND public.can_read_presentation_file(name));