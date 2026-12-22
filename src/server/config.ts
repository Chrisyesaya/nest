export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
export const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

/** Tanpa alamat dan key Supabase, Nest hanya berjalan sebagai demo. */
export const hasServer = Boolean(SUPABASE_URL && SUPABASE_KEY)
