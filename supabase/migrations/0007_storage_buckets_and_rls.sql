-- ============================================================================
-- communX — Migration 0007: Private Storage Buckets & storage.objects RLS
-- Buckets:
--   avatars   (private, max 2 MB, jpg/png/webp — NO SVG)
--   documents (private, max 15 MB, pdf/docx/xlsx/txt/jpg/png)
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'avatars',
    'avatars',
    false,
    2097152,
    ARRAY['image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'documents',
    'documents',
    false,
    15728640,
    ARRAY[
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'text/plain',
      'image/jpeg',
      'image/png'
    ]
  )
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- ---------- avatars RLS (<auth.uid()>/filename) ----------

CREATE POLICY avatars_select
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.has_any_role(ARRAY['super_admin', 'admin', 'membership_manager'])
      OR (
        public.is_verified_member()
        AND EXISTS (
          SELECT 1
          FROM public.profiles p
          INNER JOIN public.memberships m
            ON m.profile_id = p.id
            AND m.verification_status = 'verified'
            AND m.membership_status = 'active'
          INNER JOIN public.user_preferences up
            ON up.profile_id = p.id
            AND up.directory_visible = true
          WHERE p.id::text = (storage.foldername(name))[1]
        )
      )
    )
  );

CREATE POLICY avatars_insert_own
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND name !~ '^/'
    AND name !~ '\\'
    AND position('..' in name) = 0
  );

CREATE POLICY avatars_update_own
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND name !~ '^/'
    AND name !~ '\\'
    AND position('..' in name) = 0
  );

CREATE POLICY avatars_delete_own
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- ---------- documents RLS (strictly tied to public.documents.visibility) ----------

CREATE POLICY documents_storage_select
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'documents'
    AND EXISTS (
      SELECT 1
      FROM public.documents d
      WHERE d.storage_path = name
        AND (
          d.visibility = 'all_members'
          OR (d.visibility = 'verified_only' AND public.is_verified_member())
          OR (d.visibility = 'leadership' AND public.has_any_role(ARRAY[
            'super_admin', 'admin', 'membership_manager', 'finance_manager',
            'communications_manager', 'department_head', 'project_coordinator',
            'events_coordinator', 'volunteer_coordinator'
          ]) AND (
            d.department_id IS NULL
            OR public.is_admin_or_above()
            OR public.is_department_head_of(d.department_id)
          ))
          OR (d.visibility = 'finance_only' AND public.has_any_role(ARRAY[
            'super_admin', 'admin', 'finance_manager'
          ]))
          OR (d.visibility = 'admins_only' AND public.is_admin_or_above())
        )
    )
  );

-- Aligns 1:1 with public.documents_insert_scoped & guard_document_write()
-- Folder rules:
--   Global categories: <governance|membership|identity|records|finance>/<file>
--   Department files:  departments/<department_uuid>/<file>
CREATE POLICY documents_storage_insert
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'documents'
    AND COALESCE(NULLIF(owner_id, ''), owner::text) = auth.uid()::text
    AND name !~ '^/'
    AND name !~ '\\'
    AND position('..' in name) = 0
    AND (
      (
        public.is_admin_or_above()
        AND (storage.foldername(name))[1] IN (
          'governance', 'membership', 'identity', 'records', 'finance', 'departments'
        )
      )
      OR ((storage.foldername(name))[1] = 'membership' AND public.has_role('membership_manager'))
      OR ((storage.foldername(name))[1] = 'finance' AND public.has_role('finance_manager'))
      OR ((storage.foldername(name))[1] = 'identity' AND public.has_role('communications_manager'))
      OR (
        (storage.foldername(name))[1] = 'departments'
        AND (storage.foldername(name))[2] ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
        AND public.is_department_head_of(((storage.foldername(name))[2])::uuid)
      )
    )
  );

CREATE POLICY documents_storage_delete
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'documents'
    AND public.is_admin_or_above()
  );
