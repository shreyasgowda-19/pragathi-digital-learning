-- ============================================================================
-- PRAGATHI Learning Games Module (Classes 1-5)
-- Final Hardened Migration: Tables, Constraints, Indexes, Triggers & RLS
--
-- IMPORTANT:
--   1. Review and approve before applying in Supabase SQL Editor.
--   2. Do NOT disable RLS or use a Service Role Key on client or API routes.
--   3. Existing PRAGATHI tables, policies, and auth flows are preserved untouched.
-- ============================================================================

-- 1. Game Attempts Table
-- Stores each completed learning game attempt with unique attempt_id for
-- offline sync deduplication and authorized teacher/admin analytics.
CREATE TABLE IF NOT EXISTS public.game_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id uuid NOT NULL UNIQUE,
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  class_id uuid NULL REFERENCES public.classes(id) ON DELETE SET NULL,
  game_id text NOT NULL,
  category text NOT NULL CHECK (
    category IN (
      'math-adventure',
      'word-explorer',
      'kannada-akshara',
      'science-explorer',
      'quick-quiz'
    )
  ),
  subject text NOT NULL CHECK (
    subject IN ('Mathematics', 'English', 'Kannada', 'Science')
  ),
  class_level integer NOT NULL CHECK (class_level BETWEEN 1 AND 5),
  language text NOT NULL CHECK (language IN ('English', 'Kannada')),
  score integer NOT NULL CHECK (score >= 0),
  max_score integer NOT NULL CHECK (max_score > 0),
  points_earned integer NOT NULL CHECK (points_earned >= 0),
  correct_count integer NOT NULL DEFAULT 0 CHECK (correct_count >= 0),
  total_questions integer NOT NULL CHECK (total_questions BETWEEN 1 AND 50),
  completion_status text NOT NULL DEFAULT 'completed' CHECK (
    completion_status IN ('completed', 'in_progress')
  ),
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  attempted_at timestamptz NOT NULL DEFAULT now(),
  synced_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT game_attempts_category_subject_match CHECK (
    (category = 'math-adventure' AND subject = 'Mathematics')
    OR (category = 'word-explorer' AND subject = 'English')
    OR (category = 'kannada-akshara' AND subject = 'Kannada')
    OR (category = 'science-explorer' AND subject = 'Science')
    OR (category = 'quick-quiz' AND subject IN ('Mathematics', 'English', 'Kannada', 'Science'))
  ),
  CONSTRAINT game_attempts_details_object CHECK (jsonb_typeof(details) = 'object'),
  CONSTRAINT game_attempts_max_score_formula CHECK (max_score = total_questions * 10),
  CONSTRAINT game_attempts_score_bounds CHECK (
    score <= max_score
    AND score >= (correct_count * 5)
    AND score <= (correct_count * 10)
    AND (score % 5) = 0
  ),
  CONSTRAINT game_attempts_correct_bounds CHECK (correct_count <= total_questions),
  CONSTRAINT game_attempts_points_upper_bound CHECK (points_earned <= (total_questions * 10) + 35),
  CONSTRAINT game_attempts_incomplete_no_rewards CHECK (
    completion_status = 'completed'
    OR (score = 0 AND points_earned = 0 AND correct_count = 0)
  )
);

CREATE INDEX IF NOT EXISTS idx_game_attempts_student_attempted
  ON public.game_attempts (student_id, attempted_at DESC);

CREATE INDEX IF NOT EXISTS idx_game_attempts_student_school_cat_lvl
  ON public.game_attempts (student_id, school_id, category, class_level)
  WHERE completion_status = 'completed';

CREATE INDEX IF NOT EXISTS idx_game_attempts_school_category_class
  ON public.game_attempts (school_id, category, class_level);

CREATE INDEX IF NOT EXISTS idx_game_attempts_school_subject
  ON public.game_attempts (school_id, subject);

-- 2. Student Game Achievements Table
-- Populated exclusively by server-side trigger on public.game_attempts.
-- Students have READ-ONLY (SELECT) access and cannot self-award badges.
CREATE TABLE IF NOT EXISTS public.student_game_achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  badge_id text NOT NULL CHECK (
    badge_id IN (
      'math-explorer',
      'word-master',
      'kannada-star',
      'science-explorer',
      'quiz-champion',
      'learning-champion'
    )
  ),
  unlocked_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT student_game_achievements_unique UNIQUE (student_id, badge_id)
);

CREATE INDEX IF NOT EXISTS idx_student_game_achievements_school
  ON public.student_game_achievements (school_id, student_id);

-- 3. Teacher Game Assignments / Recommendations Table (Phase 10 Preparation)
-- Enables teachers to assign or recommend specific game categories to classes.
CREATE TABLE IF NOT EXISTS public.game_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  teacher_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category text NOT NULL CHECK (
    category IN (
      'math-adventure',
      'word-explorer',
      'kannada-akshara',
      'science-explorer',
      'quick-quiz'
    )
  ),
  subject text NOT NULL CHECK (
    subject IN ('Mathematics', 'English', 'Kannada', 'Science')
  ),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 200),
  is_recommended boolean NOT NULL DEFAULT true,
  due_date date NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT game_assignments_category_subject_match CHECK (
    (category = 'math-adventure' AND subject = 'Mathematics')
    OR (category = 'word-explorer' AND subject = 'English')
    OR (category = 'kannada-akshara' AND subject = 'Kannada')
    OR (category = 'science-explorer' AND subject = 'Science')
    OR (category = 'quick-quiz' AND subject IN ('Mathematics', 'English', 'Kannada', 'Science'))
  )
);

CREATE INDEX IF NOT EXISTS idx_game_assignments_school_class
  ON public.game_assignments (school_id, class_id, created_at DESC);

-- 4. RLS Helper Function for Consistent Role & Approved-School Verification
-- Checks ONLY auth.uid() (cannot be used to probe other users). Avoids RLS
-- failures when Students or Teachers cannot directly query public.schools.
CREATE OR REPLACE FUNCTION public.is_active_user_in_approved_school(
  p_expected_role text,
  p_school_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles AS p
    JOIN public.schools AS s
      ON s.id = p.school_id
    WHERE p.id = auth.uid()
      AND pg_catalog.lower(pg_catalog.btrim(COALESCE(p.role, ''))) =
          pg_catalog.lower(pg_catalog.btrim(COALESCE(p_expected_role, '')))
      AND COALESCE(p.is_active, true) = true
      AND s.status = 'Approved'
      AND p_school_id IS NOT NULL
      AND p.school_id = p_school_id
  );
$$;

REVOKE ALL ON FUNCTION public.is_active_user_in_approved_school(text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_active_user_in_approved_school(text, uuid) TO authenticated;

-- 5. Hardened Server-side Identity, Enrollment & Score Validation Trigger
-- Security properties:
--   - SET search_path = '' with schema-qualified tables/functions and valid
--     standard SQL special expressions (COALESCE, NULLIF, LEAST, SUBSTRING...FROM).
--   - Resolves student_id strictly from auth.uid() and school_id from public.profiles.
--   - Requires active Student profile in an Approved school.
--   - Requires class_id to be non-null and enrolled in public.class_students.
--   - Validates class_level against the enrolled public.classes.class_name.
--   - Requires valid JSON object details with non-negative integer firstTryCount
--     and retriedCount for completed attempts (cannot be bypassed by omitting).
--   - Serializes concurrent submissions per (student_id, category, class_level)
--     with pg_advisory_xact_lock so simultaneous attempts cannot falsely win
--     duplicate +15 improvement bonuses.
--   - Enforces zero rewards for incomplete attempts and server-computes
--     score, max_score, completion bonus (+20), improvement bonus (+15),
--     and points_earned.
CREATE OR REPLACE FUNCTION public.enforce_student_game_identity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid;
  v_role text;
  v_school_id uuid;
  v_is_active boolean;
  v_school_status text;
  v_class_name text;
  v_enrolled_level_text text;
  v_enrolled_level integer;
  v_prev_best_pct integer;
  v_new_pct integer;
  v_completion_bonus integer;
  v_improvement_bonus integer;
  v_first_try integer;
  v_retried integer;
  v_computed_score integer;
BEGIN
  v_uid := auth.uid();

  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to record game progress.';
  END IF;

  SELECT
    p.role,
    p.school_id,
    COALESCE(p.is_active, true),
    s.status
  INTO
    v_role,
    v_school_id,
    v_is_active,
    v_school_status
  FROM public.profiles AS p
  LEFT JOIN public.schools AS s
    ON s.id = p.school_id
  WHERE p.id = v_uid;

  IF NOT FOUND
     OR pg_catalog.lower(pg_catalog.btrim(COALESCE(v_role, ''))) <> 'student'
     OR NOT v_is_active THEN
    RAISE EXCEPTION 'Only active student accounts can record game attempts.';
  END IF;

  IF v_school_id IS NULL OR v_school_status IS DISTINCT FROM 'Approved' THEN
    RAISE EXCEPTION 'Student school is missing or not approved.';
  END IF;

  -- Never trust client-supplied identity or school
  NEW.student_id := v_uid;
  NEW.school_id := v_school_id;

  IF TG_TABLE_NAME = 'game_attempts' THEN
    -- Require actual class enrollment for the authenticated student
    IF NEW.class_id IS NULL THEN
      RAISE EXCEPTION 'A valid enrolled class_id is required.';
    END IF;

    SELECT c.class_name
      INTO v_class_name
      FROM public.class_students AS cs
      JOIN public.classes AS c
        ON c.id = cs.class_id
       AND c.school_id = cs.school_id
     WHERE cs.student_id = v_uid
       AND cs.class_id = NEW.class_id
       AND cs.school_id = v_school_id
     LIMIT 1;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Student is not enrolled in the specified class for this school.';
    END IF;

    -- Verify class_level matches the enrolled class_name (e.g. 'Class 1'..'Class 5')
    v_enrolled_level_text := NULLIF(
      pg_catalog.ltrim(
        COALESCE(SUBSTRING(COALESCE(v_class_name, '') FROM '[0-9]+'), ''),
        '0'
      ),
      ''
    );

    IF v_enrolled_level_text IS NULL OR v_enrolled_level_text NOT IN ('1', '2', '3', '4', '5') THEN
      RAISE EXCEPTION 'Enrolled class is not mapped to Classes 1-5.';
    END IF;

    v_enrolled_level := v_enrolled_level_text::integer;

    IF NEW.class_level IS DISTINCT FROM v_enrolled_level THEN
      RAISE EXCEPTION 'Game class_level (%) does not match enrolled class (%).', NEW.class_level, v_enrolled_level;
    END IF;

    -- Validate category-to-subject alignment
    IF (NEW.category = 'math-adventure' AND NEW.subject <> 'Mathematics')
       OR (NEW.category = 'word-explorer' AND NEW.subject <> 'English')
       OR (NEW.category = 'kannada-akshara' AND NEW.subject <> 'Kannada')
       OR (NEW.category = 'science-explorer' AND NEW.subject <> 'Science') THEN
      RAISE EXCEPTION 'Game subject does not match the selected category.';
    END IF;

    -- Normalize details as a JSON object
    NEW.details := COALESCE(NEW.details, '{}'::jsonb);
    IF pg_catalog.jsonb_typeof(NEW.details) <> 'object' THEN
      RAISE EXCEPTION 'Attempt details must be a JSON object.';
    END IF;

    -- Normalize game_id and server sync timestamp; clamp future attempted_at
    NEW.game_id := NEW.category;
    NEW.synced_at := pg_catalog.now();
    NEW.attempted_at := LEAST(
      COALESCE(NEW.attempted_at, pg_catalog.now()),
      pg_catalog.now() + interval '5 minutes'
    );

    -- Server-authoritative score and reward recomputation
    IF NEW.total_questions IS NULL OR NEW.total_questions < 1 OR NEW.total_questions > 50 THEN
      RAISE EXCEPTION 'total_questions must be between 1 and 50.';
    END IF;

    NEW.max_score := NEW.total_questions * 10;

    IF NEW.completion_status <> 'completed' THEN
      -- Incomplete attempts must never receive scores or completion rewards
      NEW.score := 0;
      NEW.correct_count := 0;
      NEW.points_earned := 0;
      NEW.details := pg_catalog.jsonb_set(
        pg_catalog.jsonb_set(
          pg_catalog.jsonb_set(NEW.details, '{firstTryCount}', '0'::jsonb, true),
          '{retriedCount}',
          '0'::jsonb,
          true
        ),
        '{improvementBonus}',
        '0'::jsonb,
        true
      );
    ELSE
      IF NEW.correct_count IS NULL OR NEW.correct_count < 0 OR NEW.correct_count > NEW.total_questions THEN
        RAISE EXCEPTION 'correct_count out of valid bounds.';
      END IF;

      -- Require mandatory firstTryCount and retriedCount integer numbers in details
      IF NOT (NEW.details ? 'firstTryCount')
         OR NOT (NEW.details ? 'retriedCount')
         OR pg_catalog.jsonb_typeof(NEW.details->'firstTryCount') <> 'number'
         OR pg_catalog.jsonb_typeof(NEW.details->'retriedCount') <> 'number'
         OR NOT ((NEW.details->>'firstTryCount') ~ '^[0-9]{1,2}$')
         OR NOT ((NEW.details->>'retriedCount') ~ '^[0-9]{1,2}$') THEN
        RAISE EXCEPTION 'Completed attempts require valid non-negative integer firstTryCount and retriedCount.';
      END IF;

      v_first_try := (NEW.details->>'firstTryCount')::integer;
      v_retried := (NEW.details->>'retriedCount')::integer;

      IF (v_first_try + v_retried) <> NEW.correct_count THEN
        RAISE EXCEPTION 'firstTryCount + retriedCount must equal correct_count.';
      END IF;

      v_computed_score := (v_first_try * 10) + (v_retried * 5);

      IF NEW.score IS DISTINCT FROM v_computed_score THEN
        RAISE EXCEPTION 'Submitted score does not match firstTryCount and retriedCount.';
      END IF;

      NEW.score := v_computed_score;

      v_completion_bonus := CASE
        WHEN NEW.correct_count = NEW.total_questions THEN 20
        ELSE 0
      END;

      -- Serialize concurrent inserts for the same (student_id, category, class_level)
      -- so simultaneous attempts cannot both see stale prior scores and both win
      -- the +15 improvement bonus.
      PERFORM pg_catalog.pg_advisory_xact_lock(
        pg_catalog.hashtext(v_uid::text),
        pg_catalog.hashtext(NEW.category || ':' || NEW.class_level::text)
      );

      SELECT pg_catalog.max(
        pg_catalog.round((ga.score::numeric / ga.max_score::numeric) * 100)::integer
      )
        INTO v_prev_best_pct
        FROM public.game_attempts AS ga
       WHERE ga.student_id = v_uid
         AND ga.school_id = v_school_id
         AND ga.category = NEW.category
         AND ga.class_level = NEW.class_level
         AND ga.completion_status = 'completed'
         AND ga.correct_count > 0;

      v_new_pct := pg_catalog.round((NEW.score::numeric / NEW.max_score::numeric) * 100)::integer;

      v_improvement_bonus := CASE
        WHEN v_prev_best_pct IS NOT NULL AND v_new_pct > v_prev_best_pct THEN 15
        ELSE 0
      END;

      NEW.points_earned := NEW.score + v_completion_bonus + v_improvement_bonus;
      NEW.details := pg_catalog.jsonb_set(
        NEW.details,
        '{improvementBonus}',
        pg_catalog.to_jsonb(v_improvement_bonus),
        true
      );
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_student_game_identity() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_enforce_game_attempt_identity ON public.game_attempts;
CREATE TRIGGER trg_enforce_game_attempt_identity
  BEFORE INSERT ON public.game_attempts
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_student_game_identity();

-- 6. Server-side Achievement Awarding Trigger
-- Automatically awards badges in public.student_game_achievements strictly
-- from valid completed rows in public.game_attempts scoped to student & school.
CREATE OR REPLACE FUNCTION public.award_student_game_achievements()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_categories_count integer;
  v_total_points integer;
BEGIN
  IF NEW.completion_status <> 'completed' OR NEW.correct_count <> NEW.total_questions THEN
    RETURN NEW;
  END IF;

  IF NEW.category = 'math-adventure' THEN
    INSERT INTO public.student_game_achievements (student_id, school_id, badge_id)
    VALUES (NEW.student_id, NEW.school_id, 'math-explorer')
    ON CONFLICT (student_id, badge_id) DO NOTHING;
  ELSIF NEW.category = 'word-explorer' THEN
    INSERT INTO public.student_game_achievements (student_id, school_id, badge_id)
    VALUES (NEW.student_id, NEW.school_id, 'word-master')
    ON CONFLICT (student_id, badge_id) DO NOTHING;
  ELSIF NEW.category = 'kannada-akshara' THEN
    INSERT INTO public.student_game_achievements (student_id, school_id, badge_id)
    VALUES (NEW.student_id, NEW.school_id, 'kannada-star')
    ON CONFLICT (student_id, badge_id) DO NOTHING;
  ELSIF NEW.category = 'science-explorer' THEN
    INSERT INTO public.student_game_achievements (student_id, school_id, badge_id)
    VALUES (NEW.student_id, NEW.school_id, 'science-explorer')
    ON CONFLICT (student_id, badge_id) DO NOTHING;
  ELSIF NEW.category = 'quick-quiz' AND (NEW.score * 100) >= (NEW.max_score * 80) THEN
    INSERT INTO public.student_game_achievements (student_id, school_id, badge_id)
    VALUES (NEW.student_id, NEW.school_id, 'quiz-champion')
    ON CONFLICT (student_id, badge_id) DO NOTHING;
  END IF;

  SELECT
    pg_catalog.count(DISTINCT ga.category)::integer,
    COALESCE(pg_catalog.sum(ga.points_earned), 0)::integer
  INTO v_categories_count, v_total_points
  FROM public.game_attempts AS ga
  WHERE ga.student_id = NEW.student_id
    AND ga.school_id = NEW.school_id
    AND ga.completion_status = 'completed'
    AND ga.correct_count = ga.total_questions;

  IF v_categories_count >= 5 OR v_total_points >= 200 THEN
    INSERT INTO public.student_game_achievements (student_id, school_id, badge_id)
    VALUES (NEW.student_id, NEW.school_id, 'learning-champion')
    ON CONFLICT (student_id, badge_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.award_student_game_achievements() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_award_student_game_achievements ON public.game_attempts;
CREATE TRIGGER trg_award_student_game_achievements
  AFTER INSERT ON public.game_attempts
  FOR EACH ROW
  EXECUTE FUNCTION public.award_student_game_achievements();

-- Keep legacy trigger slot cleaned up if it existed previously
DROP TRIGGER IF EXISTS trg_enforce_game_achievement_identity ON public.student_game_achievements;

-- 7. Server-side Teacher Game Assignment Validation Trigger
-- Guarantees teacher_id and school_id cannot be forged on INSERT or changed on UPDATE,
-- and verifies the target class belongs to the authenticated teacher in their school.
CREATE OR REPLACE FUNCTION public.enforce_teacher_game_assignment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid;
  v_role text;
  v_school_id uuid;
  v_is_active boolean;
  v_school_status text;
BEGIN
  v_uid := auth.uid();

  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to manage game assignments.';
  END IF;

  SELECT
    p.role,
    p.school_id,
    COALESCE(p.is_active, true),
    s.status
  INTO
    v_role,
    v_school_id,
    v_is_active,
    v_school_status
  FROM public.profiles AS p
  LEFT JOIN public.schools AS s
    ON s.id = p.school_id
  WHERE p.id = v_uid;

  IF NOT FOUND
     OR pg_catalog.lower(pg_catalog.btrim(COALESCE(v_role, ''))) <> 'teacher'
     OR NOT v_is_active THEN
    RAISE EXCEPTION 'Only active teacher accounts can manage game assignments.';
  END IF;

  IF v_school_id IS NULL OR v_school_status IS DISTINCT FROM 'Approved' THEN
    RAISE EXCEPTION 'Teacher school is missing or not approved.';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.classes AS c
    WHERE c.id = NEW.class_id
      AND c.school_id = v_school_id
      AND c.class_teacher_id = v_uid
  ) THEN
    RAISE EXCEPTION 'Teachers can only manage game assignments for their own assigned classes.';
  END IF;

  NEW.teacher_id := v_uid;
  NEW.school_id := v_school_id;

  IF TG_OP = 'UPDATE' THEN
    NEW.created_at := OLD.created_at;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_teacher_game_assignment() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_enforce_teacher_game_assignment ON public.game_assignments;
CREATE TRIGGER trg_enforce_teacher_game_assignment
  BEFORE INSERT OR UPDATE ON public.game_assignments
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_teacher_game_assignment();

-- 8. Explicit Least-Privilege Table Grants & Revokes
REVOKE ALL ON TABLE public.game_attempts FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON TABLE public.game_attempts TO authenticated;

REVOKE ALL ON TABLE public.student_game_achievements FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.student_game_achievements TO authenticated;

REVOKE ALL ON TABLE public.game_assignments FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.game_assignments TO authenticated;

-- 9. Enable Row-Level Security (RLS)
ALTER TABLE public.game_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_game_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_assignments ENABLE ROW LEVEL SECURITY;

-- 10. RLS Policies for public.game_attempts
DROP POLICY IF EXISTS "Students can view own game attempts" ON public.game_attempts;
CREATE POLICY "Students can view own game attempts"
  ON public.game_attempts
  FOR SELECT
  TO authenticated
  USING (
    student_id = auth.uid()
    AND public.is_active_user_in_approved_school('Student', game_attempts.school_id)
  );

DROP POLICY IF EXISTS "Students can insert own game attempts" ON public.game_attempts;
CREATE POLICY "Students can insert own game attempts"
  ON public.game_attempts
  FOR INSERT
  TO authenticated
  WITH CHECK (
    student_id = auth.uid()
    AND class_id IS NOT NULL
    AND (
      completion_status = 'completed'
      OR (score = 0 AND points_earned = 0 AND correct_count = 0)
    )
    AND public.is_active_user_in_approved_school('Student', game_attempts.school_id)
    AND EXISTS (
      SELECT 1
      FROM public.class_students AS cs
      JOIN public.classes AS c
        ON c.id = cs.class_id
       AND c.school_id = cs.school_id
      WHERE cs.student_id = auth.uid()
        AND cs.class_id = game_attempts.class_id
        AND cs.school_id = game_attempts.school_id
        AND NULLIF(
          ltrim(COALESCE(SUBSTRING(COALESCE(c.class_name, '') FROM '[0-9]+'), ''), '0'),
          ''
        ) = game_attempts.class_level::text
    )
  );

DROP POLICY IF EXISTS "Teachers can view assigned class students game attempts" ON public.game_attempts;
CREATE POLICY "Teachers can view assigned class students game attempts"
  ON public.game_attempts
  FOR SELECT
  TO authenticated
  USING (
    public.is_active_user_in_approved_school('Teacher', game_attempts.school_id)
    AND EXISTS (
      SELECT 1
      FROM public.classes AS c
      JOIN public.class_students AS cs
        ON cs.class_id = c.id
       AND cs.school_id = c.school_id
      WHERE c.school_id = game_attempts.school_id
        AND c.class_teacher_id = auth.uid()
        AND cs.student_id = game_attempts.student_id
    )
  );

DROP POLICY IF EXISTS "School Admins can view own school game attempts" ON public.game_attempts;
CREATE POLICY "School Admins can view own school game attempts"
  ON public.game_attempts
  FOR SELECT
  TO authenticated
  USING (
    public.is_active_user_in_approved_school('School Admin', game_attempts.school_id)
  );

DROP POLICY IF EXISTS "Super Admins can view all game attempts" ON public.game_attempts;
CREATE POLICY "Super Admins can view all game attempts"
  ON public.game_attempts
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.profiles AS sp
      WHERE sp.id = auth.uid()
        AND lower(btrim(COALESCE(sp.role, ''))) = 'super admin'
        AND COALESCE(sp.is_active, true) = true
    )
  );

-- 11. RLS Policies for public.student_game_achievements (No Student INSERT/UPDATE/DELETE)
DROP POLICY IF EXISTS "Students can insert own game achievements" ON public.student_game_achievements;

DROP POLICY IF EXISTS "Students can view own game achievements" ON public.student_game_achievements;
CREATE POLICY "Students can view own game achievements"
  ON public.student_game_achievements
  FOR SELECT
  TO authenticated
  USING (
    student_id = auth.uid()
    AND public.is_active_user_in_approved_school('Student', student_game_achievements.school_id)
  );

DROP POLICY IF EXISTS "Teachers can view assigned class students achievements" ON public.student_game_achievements;
CREATE POLICY "Teachers can view assigned class students achievements"
  ON public.student_game_achievements
  FOR SELECT
  TO authenticated
  USING (
    public.is_active_user_in_approved_school('Teacher', student_game_achievements.school_id)
    AND EXISTS (
      SELECT 1
      FROM public.classes AS c
      JOIN public.class_students AS cs
        ON cs.class_id = c.id
       AND cs.school_id = c.school_id
      WHERE c.school_id = student_game_achievements.school_id
        AND c.class_teacher_id = auth.uid()
        AND cs.student_id = student_game_achievements.student_id
    )
  );

DROP POLICY IF EXISTS "School Admins can view own school game achievements" ON public.student_game_achievements;
CREATE POLICY "School Admins can view own school game achievements"
  ON public.student_game_achievements
  FOR SELECT
  TO authenticated
  USING (
    public.is_active_user_in_approved_school('School Admin', student_game_achievements.school_id)
  );

DROP POLICY IF EXISTS "Super Admins can view all game achievements" ON public.student_game_achievements;
CREATE POLICY "Super Admins can view all game achievements"
  ON public.student_game_achievements
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.profiles AS sp
      WHERE sp.id = auth.uid()
        AND lower(btrim(COALESCE(sp.role, ''))) = 'super admin'
        AND COALESCE(sp.is_active, true) = true
    )
  );

-- 12. RLS Policies for public.game_assignments (Explicit per-operation policies)
DROP POLICY IF EXISTS "Students can view own class game assignments" ON public.game_assignments;
CREATE POLICY "Students can view own class game assignments"
  ON public.game_assignments
  FOR SELECT
  TO authenticated
  USING (
    public.is_active_user_in_approved_school('Student', game_assignments.school_id)
    AND EXISTS (
      SELECT 1
      FROM public.class_students AS cs
      WHERE cs.student_id = auth.uid()
        AND cs.class_id = game_assignments.class_id
        AND cs.school_id = game_assignments.school_id
    )
  );

DROP POLICY IF EXISTS "Teachers can manage own class game assignments" ON public.game_assignments;

DROP POLICY IF EXISTS "Teachers can view own class game assignments" ON public.game_assignments;
CREATE POLICY "Teachers can view own class game assignments"
  ON public.game_assignments
  FOR SELECT
  TO authenticated
  USING (
    teacher_id = auth.uid()
    AND public.is_active_user_in_approved_school('Teacher', game_assignments.school_id)
    AND EXISTS (
      SELECT 1
      FROM public.classes AS c
      WHERE c.id = game_assignments.class_id
        AND c.school_id = game_assignments.school_id
        AND c.class_teacher_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Teachers can insert own class game assignments" ON public.game_assignments;
CREATE POLICY "Teachers can insert own class game assignments"
  ON public.game_assignments
  FOR INSERT
  TO authenticated
  WITH CHECK (
    teacher_id = auth.uid()
    AND public.is_active_user_in_approved_school('Teacher', game_assignments.school_id)
    AND EXISTS (
      SELECT 1
      FROM public.classes AS c
      WHERE c.id = game_assignments.class_id
        AND c.school_id = game_assignments.school_id
        AND c.class_teacher_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Teachers can update own class game assignments" ON public.game_assignments;
CREATE POLICY "Teachers can update own class game assignments"
  ON public.game_assignments
  FOR UPDATE
  TO authenticated
  USING (
    teacher_id = auth.uid()
    AND public.is_active_user_in_approved_school('Teacher', game_assignments.school_id)
    AND EXISTS (
      SELECT 1
      FROM public.classes AS c
      WHERE c.id = game_assignments.class_id
        AND c.school_id = game_assignments.school_id
        AND c.class_teacher_id = auth.uid()
    )
  )
  WITH CHECK (
    teacher_id = auth.uid()
    AND public.is_active_user_in_approved_school('Teacher', game_assignments.school_id)
    AND EXISTS (
      SELECT 1
      FROM public.classes AS c
      WHERE c.id = game_assignments.class_id
        AND c.school_id = game_assignments.school_id
        AND c.class_teacher_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Teachers can delete own class game assignments" ON public.game_assignments;
CREATE POLICY "Teachers can delete own class game assignments"
  ON public.game_assignments
  FOR DELETE
  TO authenticated
  USING (
    teacher_id = auth.uid()
    AND public.is_active_user_in_approved_school('Teacher', game_assignments.school_id)
    AND EXISTS (
      SELECT 1
      FROM public.classes AS c
      WHERE c.id = game_assignments.class_id
        AND c.school_id = game_assignments.school_id
        AND c.class_teacher_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "School Admins can view own school game assignments" ON public.game_assignments;
CREATE POLICY "School Admins can view own school game assignments"
  ON public.game_assignments
  FOR SELECT
  TO authenticated
  USING (
    public.is_active_user_in_approved_school('School Admin', game_assignments.school_id)
  );

DROP POLICY IF EXISTS "Super Admins can view all game assignments" ON public.game_assignments;
CREATE POLICY "Super Admins can view all game assignments"
  ON public.game_assignments
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.profiles AS sp
      WHERE sp.id = auth.uid()
        AND lower(btrim(COALESCE(sp.role, ''))) = 'super admin'
        AND COALESCE(sp.is_active, true) = true
    )
  );
