DROP POLICY IF EXISTS "Own kistan progress or admin reads all" ON public.kistan_progress;
CREATE POLICY "Own kistan progress or admin reads all" ON public.kistan_progress FOR SELECT TO authenticated
USING (
  (user_id = (select auth.uid()) AND EXISTS (SELECT 1 FROM public.access_requests ar WHERE ar.user_id = (select auth.uid()) AND ar.status = 'approved'))
  OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = (select auth.uid()) AND ur.role = 'admin')
);
DROP TRIGGER IF EXISTS access_requests_assign_class ON public.access_requests;