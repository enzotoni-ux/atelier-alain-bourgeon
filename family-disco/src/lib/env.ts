export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
export const SUPABASE_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';
/** Faux tant que Supabase n'est pas branché : le site affiche alors un écran « configuration » sans aucune donnée. */
export const isConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON);
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? '';
