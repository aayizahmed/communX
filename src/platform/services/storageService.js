import { getSupabaseClient } from '../lib/supabaseClient';

const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB
const ALLOWED_AVATAR_TYPES = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
]);

export function validateAvatarFile(file) {
  if (!file) return 'Please select an image file.';
  if (!ALLOWED_AVATAR_TYPES.has(file.type)) {
    return 'Only JPG, PNG, or WebP images are permitted (SVG is disallowed).';
  }
  if (file.size > MAX_AVATAR_BYTES) {
    return 'Profile image must be 2 MB or smaller.';
  }
  return '';
}

export async function uploadAvatar(userId, file, previousPath = null) {
  const validationError = validateAvatarFile(file);
  if (validationError) throw new Error(validationError);

  const supabase = getSupabaseClient();
  const ext = ALLOWED_AVATAR_TYPES.get(file.type);
  const path = `${userId}/avatar-${Date.now()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('avatars')
    .upload(path, file, {
      contentType: file.type,
      upsert: false,
      cacheControl: '3600',
    });

  if (uploadError) throw uploadError;

  // Clean up previous avatar object if one existed
  if (previousPath && previousPath.startsWith(`${userId}/`)) {
    await supabase.storage.from('avatars').remove([previousPath]);
  }

  return path;
}

export async function getAvatarSignedUrl(avatarPath, expiresInSeconds = 3600) {
  if (!avatarPath) return null;
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.storage
    .from('avatars')
    .createSignedUrl(avatarPath, expiresInSeconds);
  if (error) throw error;
  return data.signedUrl;
}
