CREATE TABLE public.mangdtraning_progress (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  module text NOT NULL CHECK (module IN ('ak6')),
  areas jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, module)
);
GRANT SELECT ON public.mangdtraning_progress TO authenticated;
GRANT ALL ON public.mangdtraning_progress TO service_role;
ALTER TABLE public.mangdtraning_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own or admin read mangdtraning progress" ON public.mangdtraning_progress
  FOR SELECT TO authenticated
  USING (
    (user_id = (select auth.uid()) AND EXISTS (SELECT 1 FROM public.access_requests ar WHERE ar.user_id = (select auth.uid()) AND ar.status = 'approved'))
    OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = (select auth.uid()) AND ur.role = 'admin')
  );