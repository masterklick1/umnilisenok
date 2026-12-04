-- Additive, repeatable setup. All access goes through the authenticated Edge handler.
CREATE TABLE IF NOT EXISTS public.child_access_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  child_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  section text NOT NULL CHECK (section IN ('math','reading','tales','english','world','creativity','home','intellect','games','voice')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','dismissed')),
  last_requested_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(parent_id, child_id)
);
CREATE INDEX IF NOT EXISTS child_access_requests_parent_pending ON public.child_access_requests(parent_id, status, last_requested_at DESC);
ALTER TABLE public.child_access_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.child_access_requests FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.child_access_requests TO service_role;

CREATE TABLE IF NOT EXISTS public.access_request_preferences (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  language text NOT NULL CHECK (language IN ('ru','en'))
);
ALTER TABLE public.access_request_preferences ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.access_request_preferences FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.access_request_preferences TO service_role;

CREATE OR REPLACE FUNCTION public.create_child_access_requests(p_actor uuid, p_child uuid, p_section text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_ids uuid[]; v_parent uuid; v_id uuid;
BEGIN
  IF p_section IS NULL OR p_section NOT IN ('math','reading','tales','english','world','creativity','home','intellect','games','voice') THEN
    RAISE EXCEPTION 'Invalid section';
  END IF;
  IF p_actor IS NULL OR p_child IS NULL OR (p_actor <> p_child AND NOT EXISTS (
    SELECT 1 FROM parent_child_links WHERE parent_id=p_actor AND child_id=p_child
  )) THEN RAISE EXCEPTION 'Not authorized'; END IF;
  -- The authenticated child, or a linked parent in "play here" mode, can request.
  PERFORM pg_advisory_xact_lock(hashtextextended(p_child::text, 4197));
  IF NOT EXISTS (SELECT 1 FROM parent_child_links WHERE child_id=p_child) THEN
    RETURN jsonb_build_object('status','unlinked','ids','[]'::jsonb);
  END IF;
  v_ids := ARRAY[]::uuid[];
  FOR v_parent IN SELECT DISTINCT parent_id FROM parent_child_links WHERE child_id=p_child LOOP
    v_id := NULL;
    INSERT INTO child_access_requests(parent_id,child_id,section)
      VALUES(v_parent,p_child,p_section)
      ON CONFLICT(parent_id,child_id) DO UPDATE SET
        section=EXCLUDED.section, status='pending', last_requested_at=now()
      WHERE child_access_requests.last_requested_at <= now()-interval '24 hours'
      RETURNING id INTO v_id;
    IF v_id IS NOT NULL THEN v_ids := array_append(v_ids,v_id); END IF;
  END LOOP;
  RETURN jsonb_build_object('status',CASE WHEN cardinality(v_ids)>0 THEN 'saved' ELSE 'already_requested' END,'ids',to_jsonb(v_ids));
END;
$$;
REVOKE ALL ON FUNCTION public.create_child_access_requests(uuid,uuid,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_child_access_requests(uuid,uuid,text) TO service_role;
