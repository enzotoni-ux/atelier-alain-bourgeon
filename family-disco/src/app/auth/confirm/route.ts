import { NextResponse, type NextRequest } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { supabaseServer } from '@/lib/supabase/server';

/** Lien des e-mails d'invitation / de récupération : /auth/confirm?token_hash=…&type=invite&next=/set-password */
export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const tokenHash = searchParams.get('token_hash'); const type = searchParams.get('type') as EmailOtpType | null; const code = searchParams.get('code');
  const rawNext = searchParams.get('next') ?? '/';
  const next = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/'; // pas de redirection ouverte
  const sb = await supabaseServer();
  let error: unknown = new Error('lien invalide');
  if (tokenHash && type) ({ error } = await sb.auth.verifyOtp({ type, token_hash: tokenHash }));
  else if (code) ({ error } = await sb.auth.exchangeCodeForSession(code));
  const url = req.nextUrl.clone(); url.search = '';
  if (error) { url.pathname = '/login'; url.searchParams.set('error', 'lien'); return NextResponse.redirect(url); }
  url.pathname = type === 'invite' || type === 'recovery' ? '/set-password' : next;
  return NextResponse.redirect(url);
}
