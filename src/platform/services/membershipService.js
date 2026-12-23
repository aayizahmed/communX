import { getSupabaseClient } from '../lib/supabaseClient';

export async function fetchOwnMembershipAndRoles(userId) {
  const supabase = getSupabaseClient();
  const [membershipRes, rolesRes, requestsRes] = await Promise.all([
    supabase.from('memberships').select('*').eq('profile_id', userId).single(),
    supabase
      .from('user_roles')
      .select('role_id, department_id, assigned_at, roles(label, tier, can_access_admin)')
      .eq('user_id', userId),
    supabase
      .from('verification_requests')
      .select('*')
      .eq('profile_id', userId)
      .order('submitted_at', { ascending: false }),
  ]);

  if (membershipRes.error) throw membershipRes.error;
  if (rolesRes.error) throw rolesRes.error;
  if (requestsRes.error) throw requestsRes.error;

  return {
    membership: membershipRes.data,
    roles: rolesRes.data || [],
    requests: requestsRes.data || [],
  };
}

export async function submitVerificationRequest({ schoolReference, batchYearClaimed }) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('submit_verification_request', {
    p_school_reference: schoolReference || null,
    p_batch_year_claimed: batchYearClaimed ? Number(batchYearClaimed) : null,
  });
  if (error) throw error;
  return data;
}
