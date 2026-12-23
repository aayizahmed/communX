import { getSupabaseClient } from '../lib/supabaseClient';

export async function fetchDocuments({ category = null } = {}) {
  const supabase = getSupabaseClient();
  let query = supabase
    .from('documents')
    .select('*')
    .order('created_at', { ascending: false });

  if (category && category !== 'All') {
    query = query.eq('category', category.toLowerCase());
  }

  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

export async function createDocumentSignedUrl(storagePath, expiresInSeconds = 300) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.storage
    .from('documents')
    .createSignedUrl(storagePath, expiresInSeconds);
  if (error) throw error;
  return data.signedUrl;
}
