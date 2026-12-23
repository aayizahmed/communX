import { getSupabaseClient } from '../lib/supabaseClient';

export async function fetchOwnProfile(userId) {
  const supabase = getSupabaseClient();
  const [profileRes, skillsRes, prefsRes] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).single(),
    supabase.from('profile_skills').select('id, skill').eq('profile_id', userId).order('skill'),
    supabase.from('user_preferences').select('*').eq('profile_id', userId).single(),
  ]);

  if (profileRes.error) throw profileRes.error;
  if (skillsRes.error) throw skillsRes.error;
  if (prefsRes.error) throw prefsRes.error;

  return {
    profile: profileRes.data,
    skills: skillsRes.data || [],
    preferences: prefsRes.data,
  };
}

export async function updateOwnProfile(userId, patch) {
  const supabase = getSupabaseClient();
  // Explicitly whitelist user-editable columns only
  const allowed = {
    full_name: patch.full_name,
    phone: patch.phone,
    education: patch.education,
    batch_year: patch.batch_year,
    department_id: patch.department_id,
    profession: patch.profession,
    organisation: patch.organisation,
    location: patch.location,
    bio: patch.bio,
    avatar_path: patch.avatar_path,
    avatar_preset: patch.avatar_preset,
    profile_theme: patch.profile_theme,
    volunteer_interest: patch.volunteer_interest,
  };

  const payload = Object.fromEntries(
    Object.entries(allowed).filter(([, value]) => value !== undefined)
  );

  const { data, error } = await supabase
    .from('profiles')
    .update(payload)
    .eq('id', userId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function addProfileSkill(userId, skill) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('profile_skills')
    .insert({ profile_id: userId, skill: skill.trim() })
    .select('id, skill')
    .single();
  if (error) throw error;
  return data;
}

export async function removeProfileSkill(skillId) {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from('profile_skills').delete().eq('id', skillId);
  if (error) throw error;
}

export async function updateUserPreferences(userId, patch) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('user_preferences')
    .update(patch)
    .eq('profile_id', userId)
    .select()
    .single();
  if (error) throw error;
  return data;
}
