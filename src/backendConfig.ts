// Online features are explicitly configured per build. Keep source builds local-first.
export const backendUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? '';
export const backendKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ?? '';
export const backendConfigured = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(backendUrl) && /^sb_publishable_[a-zA-Z0-9_-]+$/.test(backendKey);
