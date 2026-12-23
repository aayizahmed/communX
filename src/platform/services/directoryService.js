import { getSupabaseClient } from '../lib/supabaseClient';

/**
 * Calls the sanitized SECURITY DEFINER RPC that omits email/phone and
 * enforces verified active membership + opt-in directory visibility.
 */
export async function fetchDirectoryProfiles({ search = '', departmentId = null, batchYear = null } = {}) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('get_directory_profiles', {
    p_search: search?.trim() || null,
    p_department_id: departmentId || null,
    p_batch_year: batchYear ? Number(batchYear) : null,
  });
  if (error) throw error;
  return data || [];
}

export async function fetchDepartments() {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('departments')
    .select('*')
    .order('code', { ascending: true });
  if (error) throw error;
  return data || [];
}
