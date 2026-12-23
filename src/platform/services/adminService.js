import { getSupabaseClient } from '../lib/supabaseClient';

export async function fetchAdminMembers() {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, initials, email, batch_year, department_id, profession, memberships(member_code, membership_status, verification_status)')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function fetchVerificationQueue() {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('verification_requests')
    .select('*, profiles:profile_id(full_name, email, batch_year, education)')
    .order('submitted_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function reviewVerificationRequest({ requestId, decision, reviewNote = '' }) {
  const supabase = getSupabaseClient();
  const { error } = await supabase.rpc('review_verification_request', {
    p_request_id: requestId,
    p_decision: decision, // 'approved' | 'in_review' | 'rejected'
    p_review_note: reviewNote || null,
  });
  if (error) throw error;
}

export async function assignUserRole({ targetUserId, roleId, departmentId = null }) {
  const supabase = getSupabaseClient();
  const { error } = await supabase.rpc('assign_user_role', {
    p_target_user_id: targetUserId,
    p_role_id: roleId,
    p_department_id: departmentId || null,
  });
  if (error) throw error;
}

export async function revokeUserRole({ targetUserId, roleId }) {
  const supabase = getSupabaseClient();
  const { error } = await supabase.rpc('revoke_user_role', {
    p_target_user_id: targetUserId,
    p_role_id: roleId,
  });
  if (error) throw error;
}

export async function fetchAnnouncements() {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('announcements')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function createAnnouncement({
  title,
  body,
  audienceScope = 'all_members',
  targetDepartmentId = null,
  status = 'draft',
  authorId,
}) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('announcements')
    .insert({
      title: title.trim(),
      body: body.trim(),
      audience_scope: audienceScope,
      target_department_id: targetDepartmentId || null,
      status,
      author_id: authorId,
      published_at: status === 'published' ? new Date().toISOString() : null,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function fetchAuditLogs(limit = 50) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('audit_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data || [];
}
