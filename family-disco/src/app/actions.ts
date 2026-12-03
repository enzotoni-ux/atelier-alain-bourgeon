'use server';
import { revalidatePath } from 'next/cache';
import { supabaseServer, supabaseService } from '@/lib/supabase/server';
import { SITE_URL } from '@/lib/env';

async function requireAdmin() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) throw new Error('Non connecté');
  const { data } = await sb.from('profiles').select('role').eq('id', user.id).maybeSingle();
  if (data?.role !== 'admin') throw new Error('Réservé aux administrateurs');
  return user;
}

export async function inviteMember(_: unknown, fd: FormData): Promise<{ ok: boolean; msg: string }> {
  try {
    await requireAdmin();
    const email = String(fd.get('email') ?? '').trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, msg: 'Adresse e-mail invalide.' };
    const redirectTo = `${SITE_URL || 'http://localhost:3000'}/auth/confirm?next=/set-password`;
    const { error } = await supabaseService().auth.admin.inviteUserByEmail(email, { redirectTo });
    if (error) return { ok: false, msg: error.message };
    revalidatePath('/admin/members');
    return { ok: true, msg: `Invitation envoyée à ${email}.` };
  } catch (e) { return { ok: false, msg: (e as Error).message }; }
}

/** Retire l'accès : supprime le compte (le profil disparaît en cascade ; ses contenus déposés restent, sans auteur). */
export async function removeMember(id: string): Promise<{ ok: boolean; msg: string }> {
  try {
    const me = await requireAdmin();
    if (me.id === id) return { ok: false, msg: 'Vous ne pouvez pas retirer votre propre accès.' };
    const { error } = await supabaseService().auth.admin.deleteUser(id);
    if (error) return { ok: false, msg: error.message };
    revalidatePath('/admin/members');
    return { ok: true, msg: 'Accès retiré.' };
  } catch (e) { return { ok: false, msg: (e as Error).message }; }
}
