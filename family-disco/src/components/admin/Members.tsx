'use client';
import { useActionState, useCallback, useEffect, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';
import { inviteMember, removeMember } from '@/app/actions';
import type { Profile } from '@/lib/types';

export function Members({ me }: { me: string }) {
  const sb = supabaseBrowser();
  const [rows, setRows] = useState<Profile[]>([]); const [note, setNote] = useState('');
  const [state, action, pending] = useActionState(inviteMember, null);
  const load = useCallback(async () => { const { data } = await sb.from('profiles').select('id,email,display_name,role,can_upload').order('email'); setRows((data ?? []) as Profile[]); }, [sb]);
  useEffect(() => { void load(); }, [load, state]);
  async function patch(id: string, p: Partial<Profile>) { const { error } = await sb.from('profiles').update(p).eq('id', id); setNote(error ? error.message : 'Enregistré.'); await load(); }
  async function remove(r: Profile) {
    if (!window.confirm(`Retirer l’accès de « ${r.email} » ? Son compte sera supprimé.`)) return;
    const res = await removeMember(r.id); setNote(res.msg); await load();
  }
  return (
    <>
      <section className="card adm-sec"><h2>Inviter un membre</h2>
        <form action={action} className="row" style={{ alignItems: 'end' }}>
          <div className="field" style={{ flex: 1, minWidth: 240, margin: 0 }}><label htmlFor="ie">Adresse e-mail</label><input id="ie" name="email" type="email" required /></div>
          <button className="btn primary" disabled={pending}>{pending ? 'Envoi…' : 'Envoyer l’invitation'}</button>
        </form>
        {state && <p role="status" className={state.ok ? 'ok' : 'error'}>{state.msg}</p>}
        <p className="muted" style={{ fontSize: '.85rem' }}>La personne reçoit un e-mail, choisit son mot de passe et accède au site. Sans invitation, personne ne peut entrer.</p>
      </section>
      <section className="adm-sec"><h2>Membres et autorisations</h2>{note && <p role="status" className="ok">{note}</p>}
        <div className="adm-wrap"><table className="adm"><thead><tr><th scope="col">E-mail</th><th scope="col">Nom affiché</th><th scope="col">Rôle</th><th scope="col">Peut déposer</th><th scope="col">Actions</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.id}><td>{r.email}</td>
              <td><input aria-label={`Nom affiché de ${r.email}`} defaultValue={r.display_name ?? ''} onBlur={(e) => e.target.value !== (r.display_name ?? '') && patch(r.id, { display_name: e.target.value })} /></td>
              <td><select aria-label={`Rôle de ${r.email}`} value={r.role} disabled={r.id === me} onChange={(e) => patch(r.id, { role: e.target.value as Profile['role'] })}><option value="member">Membre</option><option value="admin">Administrateur</option></select></td>
              <td><input type="checkbox" aria-label={`${r.email} peut déposer photos, souvenirs et créations`} checked={r.can_upload} onChange={(e) => patch(r.id, { can_upload: e.target.checked })} /></td>
              <td>{r.id !== me && <button className="btn small danger" onClick={() => remove(r)}>Retirer l’accès</button>}</td></tr>))}</tbody></table></div>
      </section>
    </>
  );
}
