CREATE TABLE public.fem_snabba_rounds (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 grade smallint NOT NULL CHECK (grade BETWEEN 6 AND 9),
 pack_key text NOT NULL,
 title text NOT NULL,
 questions jsonb NOT NULL CHECK (jsonb_typeof(questions) = 'array' AND jsonb_array_length(questions) = 5),
 is_open boolean NOT NULL DEFAULT true,
 created_by uuid NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.fem_snabba_rounds TO authenticated;
GRANT ALL ON public.fem_snabba_rounds TO service_role;
ALTER TABLE public.fem_snabba_rounds ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Teachers read rounds" ON public.fem_snabba_rounds FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Students read class rounds" ON public.fem_snabba_rounds FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.access_requests a WHERE a.user_id = auth.uid() AND a.status = 'approved') AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.class_grade = grade));
CREATE UNIQUE INDEX fem_snabba_one_open_per_grade ON public.fem_snabba_rounds(grade) WHERE is_open;
CREATE TABLE public.fem_snabba_responses (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 round_id uuid NOT NULL REFERENCES public.fem_snabba_rounds(id),
 user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 answers jsonb NOT NULL CHECK (jsonb_typeof(answers) = 'array' AND jsonb_array_length(answers) = 5),
 correct jsonb NOT NULL CHECK (jsonb_typeof(correct) = 'array' AND jsonb_array_length(correct) = 5),
 score smallint NOT NULL DEFAULT 0 CHECK (score BETWEEN 0 AND 5),
 total smallint NOT NULL DEFAULT 4 CHECK (total BETWEEN 0 AND 5 AND score <= total),
 teacher_note text NOT NULL DEFAULT '',
 reviewed_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(round_id, user_id)
);
GRANT SELECT ON public.fem_snabba_responses TO authenticated;
GRANT ALL ON public.fem_snabba_responses TO service_role;
ALTER TABLE public.fem_snabba_responses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Teachers read answers" ON public.fem_snabba_responses FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Students read own answers" ON public.fem_snabba_responses FOR SELECT TO authenticated USING (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.access_requests a WHERE a.user_id = auth.uid() AND a.status = 'approved'));
CREATE OR REPLACE FUNCTION public.open_fem_snabba(p_teacher uuid, p_grade smallint, p_pack text, p_title text, p_questions jsonb)
RETURNS public.fem_snabba_rounds LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE r public.fem_snabba_rounds;
BEGIN
 IF NOT public.has_role(p_teacher, 'admin') THEN RAISE EXCEPTION 'Endast lärare kan starta en omgång.'; END IF;
 PERFORM pg_advisory_xact_lock(57000 + p_grade::integer);
 UPDATE public.fem_snabba_rounds SET is_open = false WHERE grade = p_grade AND is_open;
 INSERT INTO public.fem_snabba_rounds(grade, pack_key, title, questions, created_by) VALUES (p_grade, p_pack, p_title, p_questions, p_teacher) RETURNING * INTO r;
 RETURN r;
END $$;
REVOKE ALL ON FUNCTION public.open_fem_snabba(uuid,smallint,text,text,jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.open_fem_snabba(uuid,smallint,text,text,jsonb) TO service_role;
CREATE OR REPLACE FUNCTION public.submit_fem_snabba(p_user uuid, p_round uuid, p_answers jsonb, p_correct jsonb)
RETURNS public.fem_snabba_responses LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE r public.fem_snabba_rounds; saved public.fem_snabba_responses; points integer; total_count integer;
BEGIN
 SELECT * INTO r FROM public.fem_snabba_rounds WHERE id = p_round FOR UPDATE;
 IF r.id IS NULL THEN RAISE EXCEPTION 'Omgången finns inte.'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.access_requests WHERE user_id = p_user AND status = 'approved') OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE id = p_user AND class_grade = r.grade) OR public.has_role(p_user, 'admin') THEN RAISE EXCEPTION 'Omgången är inte tillgänglig för ditt elevkonto.'; END IF;
 SELECT * INTO saved FROM public.fem_snabba_responses WHERE round_id = p_round AND user_id = p_user;
 IF saved.id IS NOT NULL THEN RETURN saved; END IF;
 IF NOT r.is_open THEN RAISE EXCEPTION 'Omgången är stängd. Dina svar är inte inlämnade.'; END IF;
 IF jsonb_typeof(p_answers) <> 'array' OR jsonb_array_length(p_answers) <> 5 OR jsonb_typeof(p_correct) <> 'array' OR jsonb_array_length(p_correct) <> 5 THEN RAISE EXCEPTION 'Fem svar krävs.'; END IF;
 SELECT count(*) FILTER (WHERE value = 'true'::jsonb), count(*) FILTER (WHERE value <> 'null'::jsonb) INTO points, total_count FROM jsonb_array_elements(p_correct);
 INSERT INTO public.fem_snabba_responses(round_id,user_id,answers,correct,score,total) VALUES (p_round,p_user,p_answers,p_correct,points,total_count) RETURNING * INTO saved;
 RETURN saved;
END $$;
REVOKE ALL ON FUNCTION public.submit_fem_snabba(uuid,uuid,jsonb,jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_fem_snabba(uuid,uuid,jsonb,jsonb) TO service_role;
ALTER PUBLICATION supabase_realtime ADD TABLE public.fem_snabba_rounds;
ALTER PUBLICATION supabase_realtime ADD TABLE public.fem_snabba_responses;