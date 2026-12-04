-- Restrict public insert paths to their intended form fields and caller identity.

REVOKE INSERT ON public.waitlist_task_submissions FROM anon;
DROP POLICY IF EXISTS "anon_insert_task_submissions" ON public.waitlist_task_submissions;
CREATE POLICY "signed_in_own_task_submission" ON public.waitlist_task_submissions
  FOR INSERT TO authenticated
  WITH CHECK (
    lower(submission_email) = lower(auth.email())
    AND verified_at IS NULL
    AND created_at >= now() - interval '5 minutes'
    AND created_at <= now() + interval '1 minute'
  );

REVOKE INSERT ON public.waitlist_submissions FROM anon;
DROP POLICY IF EXISTS "anon_insert_waitlist" ON public.waitlist_submissions;
CREATE POLICY "signed_in_own_waitlist_submission" ON public.waitlist_submissions
  FOR INSERT TO authenticated
  WITH CHECK (
    lower(email) = lower(auth.email())
    AND (user_id IS NULL OR user_id = auth.uid())
    AND points = 50
    AND COALESCE(x_shared, false) = false
    AND created_at >= now() - interval '5 minutes'
    AND created_at <= now() + interval '1 minute'
  );

DROP POLICY IF EXISTS "project_requests_insert_any" ON public.project_requests;
CREATE POLICY "public_project_request_form_only" ON public.project_requests
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    status = 'pending'
    AND code IS NULL
    AND expires_at IS NULL
    AND reviewed_at IS NULL
    AND reviewed_by IS NULL
    AND admin_notes IS NULL
    AND telegram_bot_added = false
    AND raidfi_community_opt_in = false
    AND char_length(trim(project_name)) BETWEEN 1 AND 200
    AND char_length(trim(founder_name)) BETWEEN 1 AND 160
    AND email ~* '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
    AND created_at >= now() - interval '5 minutes'
    AND created_at <= now() + interval '1 minute'
  );

REVOKE INSERT ON public.validation_submissions FROM anon;
DROP POLICY IF EXISTS "anon_insert_validation" ON public.validation_submissions;
CREATE POLICY "signed_in_own_validation_submission" ON public.validation_submissions
  FOR INSERT TO authenticated
  WITH CHECK (
    lower(email) = lower(auth.email())
    AND user_id IS NULL
    AND points_earned = 200
    AND created_at >= now() - interval '5 minutes'
    AND created_at <= now() + interval '1 minute'
  );

DROP POLICY IF EXISTS "system_insert_activities" ON public.user_activities;
REVOKE INSERT ON public.user_activities FROM anon;

DROP POLICY IF EXISTS "anon_insert_contact" ON public.contact_submissions;
CREATE POLICY "public_contact_form_only" ON public.contact_submissions
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    status = 'new'
    AND char_length(trim(name)) BETWEEN 1 AND 100
    AND email ~* '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
    AND char_length(trim(email)) <= 255
    AND char_length(trim(subject)) BETWEEN 1 AND 200
    AND char_length(trim(message)) BETWEEN 1 AND 2000
    AND created_at >= now() - interval '5 minutes'
    AND created_at <= now() + interval '1 minute'
  );

-- Prevent public beta applications from assigning elevated account roles.
CREATE OR REPLACE FUNCTION public.guard_public_beta_request_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_staff(auth.uid()) THEN
    NEW.requested_role := 'user';
    NEW.status := 'pending';
    NEW.code := NULL;
    NEW.expires_at := NULL;
    NEW.reviewed_at := NULL;
    NEW.admin_notes := NULL;
    NEW.reviewed_by := NULL;
    NEW.max_uses := 1;
    NEW.uses_count := 0;
    NEW.from_waitlist := false;
  END IF;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS aa_beta_requests_public_guard ON public.beta_requests;
CREATE TRIGGER aa_beta_requests_public_guard
BEFORE INSERT ON public.beta_requests
FOR EACH ROW EXECUTE FUNCTION public.guard_public_beta_request_role();

DROP POLICY IF EXISTS "Anyone can request beta access" ON public.beta_requests;
CREATE POLICY "Anyone can request beta access"
  ON public.beta_requests
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    requested_role = 'user'
    AND reviewed_by IS NULL
    AND admin_notes IS NULL
    AND max_uses = 1
    AND uses_count = 0
    AND from_waitlist = false
  );

-- Code consumption and referral attribution are restricted to the verified account owner.
CREATE OR REPLACE FUNCTION public.consume_beta_code(_code text DEFAULT NULL::text, _email text DEFAULT NULL::text, _referred_by text DEFAULT NULL::text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  r public.beta_requests%ROWTYPE;
  ic public.invite_codes%ROWTYPE;
  target_user_id uuid;
  referrer_profile public.profiles%ROWTYPE;
  ref_xp int := 50;
  role_value public.app_role;
  already_has_role boolean := false;
  clean_email text := lower(trim(COALESCE(_email, '')));
  clean_code text := upper(trim(COALESCE(_code, '')));
  clean_ref text := trim(COALESCE(_referred_by, ''));
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'authentication_required');
  END IF;
  IF clean_email = '' THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'email_required');
  END IF;

  SELECT u.id INTO target_user_id
  FROM auth.users u
  WHERE u.id = auth.uid()
    AND lower(u.email) = clean_email
    AND u.email_confirmed_at IS NOT NULL
  LIMIT 1;
  IF target_user_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'verified_account_required');
  END IF;

  SELECT EXISTS(
    SELECT 1 FROM public.user_roles WHERE user_id = target_user_id
  ) INTO already_has_role;

  -- Only burn a beta code on first activation (never on normal sign-ins).
  IF NOT already_has_role THEN
    IF clean_code <> '' THEN
      SELECT * INTO r FROM public.beta_requests
      WHERE upper(code) = clean_code AND lower(email) = clean_email
        AND status IN ('approved','redeemed') AND uses_count < max_uses
      FOR UPDATE LIMIT 1;
    ELSE
      SELECT * INTO r FROM public.beta_requests
      WHERE lower(email) = clean_email AND status IN ('approved','redeemed') AND uses_count < max_uses
      ORDER BY created_at DESC FOR UPDATE LIMIT 1;
    END IF;

    IF r.id IS NULL AND clean_code <> '' THEN
      SELECT * INTO ic FROM public.invite_codes
      WHERE upper(code) = clean_code AND used_at IS NULL
      FOR UPDATE LIMIT 1;
      IF ic.code IS NOT NULL THEN
        IF lower(ic.owner_email) = clean_email THEN
          RETURN jsonb_build_object('ok', false, 'reason', 'own_code');
        END IF;
        UPDATE public.invite_codes SET used_by_email = clean_email, used_at = now() WHERE code = ic.code;
        clean_ref := ic.code;
      END IF;
    END IF;

    IF r.id IS NOT NULL THEN
      UPDATE public.beta_requests
      SET uses_count = uses_count + 1,
          status = CASE WHEN uses_count + 1 >= max_uses THEN 'redeemed' ELSE 'approved' END,
          reviewed_at = COALESCE(reviewed_at, now()), expires_at = NULL
      WHERE id = r.id;
    END IF;
  END IF;

  IF clean_ref = '' THEN
    SELECT trim(referred_by) INTO clean_ref FROM public.beta_requests
    WHERE lower(email) = clean_email AND COALESCE(trim(referred_by),'') <> ''
    ORDER BY created_at DESC LIMIT 1;
  END IF;
  IF COALESCE(clean_ref,'') = '' THEN
    SELECT trim(referred_by) INTO clean_ref FROM public.waitlist_submissions
    WHERE lower(email) = clean_email AND COALESCE(trim(referred_by),'') <> '' LIMIT 1;
  END IF;
  clean_ref := COALESCE(clean_ref, '');

  IF target_user_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.profiles WHERE lower(email) = clean_email
  ) THEN
    INSERT INTO public.profiles (user_id, email, waitlist_completed, referral_code, beta_code)
    VALUES (
      target_user_id,
      clean_email,
      true,
      public.generate_referral_code(),
      COALESCE(NULLIF(r.code, ''), NULLIF(ic.code, ''), 'AUTO_ACCEPTED')
    )
    ON CONFLICT DO NOTHING;
  END IF;

  UPDATE public.profiles
  SET referral_code = COALESCE(NULLIF(referral_code,''), public.generate_referral_code()),
      beta_code = COALESCE(beta_code, NULLIF(r.code, ''), NULLIF(ic.code, ''), 'AUTO_ACCEPTED')
  WHERE lower(email) = clean_email;

  IF clean_ref <> '' THEN
    SELECT p.* INTO referrer_profile
    FROM public.invite_codes ic_ref
    JOIN public.profiles p ON p.user_id = ic_ref.owner_user_id
    WHERE upper(ic_ref.code) = upper(clean_ref) LIMIT 1;
    IF referrer_profile.id IS NULL THEN
      SELECT * INTO referrer_profile FROM public.profiles
      WHERE upper(referral_code) = upper(clean_ref) OR lower(email) = lower(clean_ref) LIMIT 1;
    END IF;

    IF referrer_profile.id IS NOT NULL
       AND lower(referrer_profile.email) <> clean_email
       AND EXISTS (
         SELECT 1 FROM public.profiles
         WHERE lower(email) = clean_email AND COALESCE(trim(referred_by),'') = ''
       ) THEN
      UPDATE public.profiles
      SET referred_by = referrer_profile.referral_code
      WHERE lower(email) = clean_email;
      SELECT COALESCE(referral_xp_per_signup, 50) INTO ref_xp
      FROM public.admin_settings WHERE id = 'global';
      ref_xp := COALESCE(ref_xp, 50);
      UPDATE public.profiles
      SET referral_count = COALESCE(referral_count, 0) + 1,
          total_points = COALESCE(total_points, 0) + ref_xp
      WHERE user_id = referrer_profile.user_id;
      INSERT INTO public.user_activities (user_email, activity_type, points, description)
      VALUES (referrer_profile.email, 'referral', ref_xp, 'Referred ' || clean_email);
    END IF;
  END IF;

  IF target_user_id IS NOT NULL AND NOT already_has_role THEN
    BEGIN
      role_value := COALESCE(r.requested_role, 'user')::public.app_role;
    EXCEPTION WHEN invalid_text_representation THEN
      role_value := 'user'::public.app_role;
    END;
    INSERT INTO public.user_roles (user_id, role)
    VALUES (target_user_id, role_value)
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;

  RETURN jsonb_build_object('ok', true, 'role', COALESCE(r.requested_role, 'user'));
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.consume_beta_code(text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.consume_beta_code(text, text, text) TO authenticated, service_role;