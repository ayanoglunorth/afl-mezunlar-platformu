-- Unverified accounts could read every completed profile, both through the
-- table and through SECURITY DEFINER functions. Now only verified members and
-- admins see other members. Everyone still sees their own profile.

CREATE OR REPLACE FUNCTION public.can_view_members()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE((SELECT is_verified FROM public.profiles WHERE id = auth.uid()), FALSE)
    OR public.is_platform_admin(auth.uid());
$$;

REVOKE ALL ON FUNCTION public.can_view_members() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_view_members() TO authenticated;

DROP POLICY IF EXISTS "Profiles are visible to owner, admins, and completed profiles" ON public.profiles;
CREATE POLICY "Profiles are visible to owner, admins, and completed profiles"
  ON public.profiles FOR SELECT TO authenticated
  USING (
    id = auth.uid()
    OR public.is_platform_admin(auth.uid())
    OR (is_profile_complete = TRUE AND public.can_view_members())
  );

CREATE OR REPLACE FUNCTION public.get_matching_overview()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_user_id UUID := auth.uid();
  current_profile public.profiles%ROWTYPE;
  is_mentor_seeker BOOLEAN := FALSE;
  result JSONB;
BEGIN
  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT *
  INTO current_profile
  FROM public.profiles
  WHERE id = current_user_id
  LIMIT 1;

  IF current_profile.id IS NULL THEN
    RETURN NULL;
  END IF;

  is_mentor_seeker := current_profile.role = 'student'::user_role
    OR current_profile.education_status = 'Sinava tekrar hazirlaniyorum.'
    OR current_profile.education_status = 'Sınava tekrar hazırlanıyorum.';

  SELECT jsonb_build_object(
    'currentUserId', current_user_id,
    'profile', public.profile_safe_json(current_profile),
    'socialRequests', COALESCE((
      SELECT jsonb_agg(
        to_jsonb(match)
        || jsonb_build_object(
          'other_profile', public.profile_safe_json(other_profile),
          'request_note', COALESCE(
            NULLIF(regexp_replace(reason.message, '^Mesaj:\s*', ''), ''),
            'Seninle iletisime gecmek istiyor.'
          )
        )
        ORDER BY match.created_at DESC
      )
      FROM public.matches AS match
      JOIN public.profiles AS other_profile
        ON other_profile.id = CASE
          WHEN match.user_a = current_user_id THEN match.user_b
          ELSE match.user_a
        END
      LEFT JOIN LATERAL (
        SELECT item AS message
        FROM unnest(match.match_reasons) AS item
        WHERE item LIKE 'Mesaj:%'
        LIMIT 1
      ) AS reason ON TRUE
      WHERE (match.user_a = current_user_id OR match.user_b = current_user_id)
        AND match.status = 'pending'::match_status
        AND match.requested_by IS DISTINCT FROM current_user_id
    ), '[]'::JSONB),
    'mentorSeeker', CASE WHEN is_mentor_seeker THEN jsonb_build_object(
      'mentors', COALESCE((
        SELECT jsonb_agg(public.profile_safe_json(mentor))
        FROM public.profiles AS mentor
        WHERE mentor.role = 'alumni'::user_role
          AND public.can_view_members()
      ), '[]'::JSONB),
      'requests', COALESCE((
        SELECT jsonb_agg(
          to_jsonb(request)
          || jsonb_build_object('conversation_id', conversation.id)
          ORDER BY request.created_at DESC
        )
        FROM public.mentorship_requests AS request
        LEFT JOIN public.mentorship_conversations AS conversation ON conversation.request_id = request.id
        WHERE request.student_id = current_user_id
      ), '[]'::JSONB),
      'activeMentorCounts', COALESCE((
        SELECT jsonb_object_agg(active.mentor_id, active.count)
        FROM (
          SELECT mentor_id, COUNT(*)::INTEGER AS count
          FROM public.mentorship_requests
          WHERE status = 'accepted'::mentorship_request_status
          GROUP BY mentor_id
        ) AS active
      ), '{}'::JSONB)
    ) ELSE NULL END,
    'alumni', CASE WHEN current_profile.role = 'alumni'::user_role AND NOT is_mentor_seeker THEN jsonb_build_object(
      'requests', COALESCE((
        SELECT jsonb_agg(
          to_jsonb(request)
          || jsonb_build_object(
            'student_profile', public.profile_safe_json(student),
            'conversation_id', conversation.id
          )
          ORDER BY request.created_at DESC
        )
        FROM public.mentorship_requests AS request
        LEFT JOIN public.profiles AS student ON student.id = request.student_id
        LEFT JOIN public.mentorship_conversations AS conversation ON conversation.request_id = request.id
        WHERE request.mentor_id = current_user_id
          AND request.status IN ('pending'::mentorship_request_status, 'accepted'::mentorship_request_status)
      ), '[]'::JSONB)
    ) ELSE NULL END
  )
  INTO result;

  RETURN result;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_social_board_snapshot()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_user_id UUID := auth.uid();
  result JSONB;
BEGIN
  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT jsonb_build_object(
    'recentUsers', COALESCE((
      SELECT jsonb_agg(
        jsonb_build_object(
          'id', profile.id,
          'full_name', profile.full_name,
          'role', profile.role,
          'nickname', profile.nickname,
          'last_seen_at', profile.last_seen_at,
          'is_admin', profile.role = 'admin'::user_role OR admin.user_id IS NOT NULL
        )
        ORDER BY profile.last_seen_at DESC
      )
      FROM (
        SELECT id, full_name, role, nickname, last_seen_at
        FROM public.profiles
        WHERE last_seen_at IS NOT NULL
          AND public.can_view_members()
        ORDER BY last_seen_at DESC
        LIMIT 50
      ) AS profile
      LEFT JOIN public.admin_privileges AS admin ON admin.user_id = profile.id
    ), '[]'::JSONB)
  )
  INTO result;

  RETURN result;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_forum_threads_list(p_limit INTEGER DEFAULT 250)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_user_id UUID := auth.uid();
  effective_limit INTEGER := LEAST(GREATEST(COALESCE(p_limit, 250), 1), 250);
  result JSONB;
BEGIN
  SELECT jsonb_build_object(
    'currentUserId', current_user_id,
    'categories', COALESCE((
      SELECT jsonb_agg(to_jsonb(category) ORDER BY category.sort_order ASC, category.name ASC)
      FROM public.forum_categories AS category
      WHERE category.is_active = TRUE
    ), '[]'::JSONB),
    'tags', COALESCE((
      SELECT jsonb_agg(to_jsonb(tag) ORDER BY tag.sort_order ASC, tag.name ASC)
      FROM public.forum_tags AS tag
      WHERE tag.is_active = TRUE
    ), '[]'::JSONB),
    'threads', COALESCE((
      SELECT jsonb_agg(
        to_jsonb(thread)
        || jsonb_build_object(
          'author', CASE
            WHEN thread.author_id IS NULL THEN NULL
            ELSE jsonb_build_object('id', author.id, 'full_name', author.full_name, 'role', author.role)
          END,
          'category', to_jsonb(category),
          'tags', COALESCE(thread_tags.tags, '[]'::JSONB)
        )
        ORDER BY thread.is_pinned DESC, thread.last_activity_at DESC
      )
      FROM (
        SELECT *
        FROM public.forum_threads_public
        WHERE status = 'open'
          AND is_hidden = FALSE
        ORDER BY is_pinned DESC, last_activity_at DESC
        LIMIT effective_limit
      ) AS thread
      LEFT JOIN public.profiles AS author ON author.id = thread.author_id AND public.can_view_members()
      LEFT JOIN public.forum_categories AS category ON category.id = thread.category_id
      LEFT JOIN LATERAL (
        SELECT jsonb_agg(to_jsonb(tag) ORDER BY tag.sort_order ASC, tag.name ASC) AS tags
        FROM public.forum_thread_tags AS thread_tag
        JOIN public.forum_tags AS tag ON tag.id = thread_tag.tag_id
        WHERE thread_tag.thread_id = thread.id
          AND tag.is_active = TRUE
      ) AS thread_tags ON TRUE
    ), '[]'::JSONB)
  )
  INTO result;

  RETURN result;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_forum_overview()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public, pg_temp
AS $$
DECLARE
  current_user_id UUID := auth.uid();
  result JSONB;
BEGIN
  SELECT jsonb_build_object(
    'currentUserId', current_user_id,
    'categories', COALESCE((
      SELECT jsonb_agg(
        jsonb_build_object(
          'id', category.id,
          'slug', category.slug,
          'name', category.name,
          'description', category.description,
          'icon', category.icon,
          'icon_key', category.icon_key,
          'color', category.color,
          'sort_order', category.sort_order,
          'is_active', category.is_active,
          'created_by', category.created_by,
          'is_user_created', category.is_user_created
        )
        ORDER BY category.sort_order ASC, category.name ASC
      )
      FROM public.forum_categories AS category
      WHERE category.is_active = TRUE
    ), '[]'::JSONB),
    'tags', COALESCE((
      SELECT jsonb_agg(
        jsonb_build_object(
          'id', tag.id,
          'slug', tag.slug,
          'name', tag.name,
          'color', tag.color,
          'category_id', tag.category_id,
          'sort_order', tag.sort_order,
          'is_active', tag.is_active,
          'created_at', tag.created_at
        )
        ORDER BY tag.sort_order ASC, tag.name ASC
      )
      FROM public.forum_tags AS tag
      WHERE tag.is_active = TRUE
    ), '[]'::JSONB),
    'threads', COALESCE((
      SELECT jsonb_agg(
        jsonb_build_object(
          'id', thread.id,
          'category_id', thread.category_id,
          'author_id', thread.author_id,
          'title', thread.title,
          'content', thread.content,
          'status', thread.status,
          'is_pinned', thread.is_pinned,
          'is_locked', thread.is_locked,
          'is_hidden', thread.is_hidden,
          'is_anonymous', thread.is_anonymous,
          'upvote_count', thread.upvote_count,
          'comment_count', thread.comment_count,
          'view_count', thread.view_count,
          'reaction_count', thread.reaction_count,
          'last_activity_at', thread.last_activity_at,
          'created_at', thread.created_at,
          'updated_at', thread.updated_at,
          'edited_at', thread.edited_at,
          'author', CASE
            WHEN thread.author_id IS NULL THEN NULL
            ELSE jsonb_build_object('id', author.id, 'full_name', author.full_name, 'role', author.role)
          END,
          'category', jsonb_build_object(
            'id', category.id,
            'slug', category.slug,
            'name', category.name,
            'description', category.description,
            'icon', category.icon,
            'icon_key', category.icon_key,
            'color', category.color,
            'sort_order', category.sort_order,
            'is_active', category.is_active,
            'created_by', category.created_by,
            'is_user_created', category.is_user_created
          ),
          'tags', COALESCE(thread_tags.tags, '[]'::JSONB)
        )
        ORDER BY thread.is_pinned DESC, thread.last_activity_at DESC
      )
      FROM (
        SELECT id, category_id, author_id, title, content, status, is_pinned, is_locked, is_hidden, is_anonymous,
          upvote_count, comment_count, view_count, reaction_count, last_activity_at, created_at, updated_at, edited_at
        FROM public.forum_threads_public
        WHERE status = 'open'
          AND is_hidden = FALSE
        ORDER BY is_pinned DESC, last_activity_at DESC
        LIMIT 24
      ) AS thread
      LEFT JOIN public.profiles AS author ON author.id = thread.author_id AND public.can_view_members()
      LEFT JOIN public.forum_categories AS category ON category.id = thread.category_id
      LEFT JOIN LATERAL (
        SELECT jsonb_agg(
          jsonb_build_object(
            'id', tag.id,
            'slug', tag.slug,
            'name', tag.name,
            'color', tag.color,
            'category_id', tag.category_id,
            'sort_order', tag.sort_order,
            'is_active', tag.is_active,
            'created_at', tag.created_at
          )
          ORDER BY tag.sort_order ASC, tag.name ASC
        ) AS tags
        FROM public.forum_thread_tags AS thread_tag
        JOIN public.forum_tags AS tag ON tag.id = thread_tag.tag_id
        WHERE thread_tag.thread_id = thread.id
          AND tag.is_active = TRUE
      ) AS thread_tags ON TRUE
    ), '[]'::JSONB)
  )
  INTO result;

  RETURN result;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_forum_category_detail(
  p_category_slug TEXT,
  p_tag_slug TEXT DEFAULT '',
  p_sort TEXT DEFAULT 'latest'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public, pg_temp
AS $$
DECLARE
  current_user_id UUID := auth.uid();
  selected_category public.forum_categories%ROWTYPE;
  clean_tag TEXT := btrim(coalesce(p_tag_slug, ''));
  clean_sort TEXT := CASE WHEN p_sort IN ('latest', 'popular', 'unanswered') THEN p_sort ELSE 'latest' END;
  result JSONB;
BEGIN
  SELECT *
  INTO selected_category
  FROM public.forum_categories
  WHERE slug = p_category_slug
    AND is_active = TRUE
  LIMIT 1;

  IF selected_category.id IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT jsonb_build_object(
    'currentUserId', current_user_id,
    'category', to_jsonb(selected_category),
    'categories', COALESCE((
      SELECT jsonb_agg(to_jsonb(category) ORDER BY category.sort_order ASC, category.name ASC)
      FROM public.forum_categories AS category
      WHERE category.is_active = TRUE
    ), '[]'::JSONB),
    'tags', COALESCE((
      SELECT jsonb_agg(to_jsonb(tag) ORDER BY tag.sort_order ASC, tag.name ASC)
      FROM public.forum_tags AS tag
      WHERE tag.is_active = TRUE
    ), '[]'::JSONB),
    'threads', COALESCE((
      SELECT jsonb_agg(
        to_jsonb(thread)
        || jsonb_build_object(
          'author', CASE
            WHEN thread.author_id IS NULL THEN NULL
            ELSE jsonb_build_object('id', author.id, 'full_name', author.full_name, 'role', author.role)
          END,
          'tags', COALESCE(thread_tags.tags, '[]'::JSONB)
        )
        ORDER BY
          thread.is_pinned DESC,
          CASE WHEN clean_sort = 'popular' THEN thread.reaction_count + thread.comment_count ELSE 0 END DESC,
          thread.last_activity_at DESC
      )
      FROM (
        SELECT *
        FROM public.forum_threads_public
        WHERE category_id = selected_category.id
          AND status = 'open'
          AND is_hidden = FALSE
          AND (clean_sort <> 'unanswered' OR comment_count = 0)
        ORDER BY is_pinned DESC, last_activity_at DESC
        LIMIT 250
      ) AS thread
      LEFT JOIN public.profiles AS author ON author.id = thread.author_id AND public.can_view_members()
      LEFT JOIN LATERAL (
        SELECT jsonb_agg(to_jsonb(tag) ORDER BY tag.sort_order ASC, tag.name ASC) AS tags
        FROM public.forum_thread_tags AS thread_tag
        JOIN public.forum_tags AS tag ON tag.id = thread_tag.tag_id
        WHERE thread_tag.thread_id = thread.id
          AND tag.is_active = TRUE
      ) AS thread_tags ON TRUE
      WHERE clean_tag = ''
        OR EXISTS (
          SELECT 1
          FROM public.forum_thread_tags AS selected_thread_tag
          JOIN public.forum_tags AS selected_tag ON selected_tag.id = selected_thread_tag.tag_id
          WHERE selected_thread_tag.thread_id = thread.id
            AND selected_tag.slug = clean_tag
            AND selected_tag.is_active = TRUE
        )
    ), '[]'::JSONB)
  )
  INTO result;

  RETURN result;
END;
$$;
