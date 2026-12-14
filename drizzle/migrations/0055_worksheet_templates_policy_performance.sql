DROP POLICY "Teachers read own worksheet templates" ON public.worksheet_templates;
DROP POLICY "Teachers create own worksheet templates" ON public.worksheet_templates;
DROP POLICY "Teachers update own worksheet templates" ON public.worksheet_templates;
DROP POLICY "Teachers delete own worksheet templates" ON public.worksheet_templates;
CREATE POLICY "Teachers read own worksheet templates" ON public.worksheet_templates FOR SELECT TO authenticated
  USING (owner_id = (select auth.uid()) AND (select public.is_approved_teacher()));
CREATE POLICY "Teachers create own worksheet templates" ON public.worksheet_templates FOR INSERT TO authenticated
  WITH CHECK (owner_id = (select auth.uid()) AND (select public.is_approved_teacher()));
CREATE POLICY "Teachers update own worksheet templates" ON public.worksheet_templates FOR UPDATE TO authenticated
  USING (owner_id = (select auth.uid()) AND (select public.is_approved_teacher()))
  WITH CHECK (owner_id = (select auth.uid()) AND (select public.is_approved_teacher()));
CREATE POLICY "Teachers delete own worksheet templates" ON public.worksheet_templates FOR DELETE TO authenticated
  USING (owner_id = (select auth.uid()) AND (select public.is_approved_teacher()));