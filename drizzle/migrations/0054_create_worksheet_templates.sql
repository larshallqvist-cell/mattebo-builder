CREATE TABLE public.worksheet_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  config jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (owner_id, name)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.worksheet_templates TO authenticated;
GRANT ALL ON public.worksheet_templates TO service_role;
ALTER TABLE public.worksheet_templates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Teachers read own worksheet templates" ON public.worksheet_templates FOR SELECT TO authenticated
  USING (owner_id = auth.uid() AND public.is_approved_teacher());
CREATE POLICY "Teachers create own worksheet templates" ON public.worksheet_templates FOR INSERT TO authenticated
  WITH CHECK (owner_id = auth.uid() AND public.is_approved_teacher());
CREATE POLICY "Teachers update own worksheet templates" ON public.worksheet_templates FOR UPDATE TO authenticated
  USING (owner_id = auth.uid() AND public.is_approved_teacher())
  WITH CHECK (owner_id = auth.uid() AND public.is_approved_teacher());
CREATE POLICY "Teachers delete own worksheet templates" ON public.worksheet_templates FOR DELETE TO authenticated
  USING (owner_id = auth.uid() AND public.is_approved_teacher());