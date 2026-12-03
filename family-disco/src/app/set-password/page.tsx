'use client';
import { useState, type FormEvent } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';

export default function SetPassword() {
  const [pw, setPw] = useState(''); const [pw2, setPw2] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault(); setErr('');
    if (pw.length < 10) return setErr('10 caractères minimum.');
    if (pw !== pw2) return setErr('Les deux mots de passe sont différents.');
    setBusy(true);
    const { error } = await supabaseBrowser().auth.updateUser({ password: pw });
    if (error) { setErr('Impossible d’enregistrer le mot de passe. Le lien a peut-être expiré : redemandez-en un.'); setBusy(false); return; }
    location.assign('/');
  }
  return (
    <main id="main" className="auth">
      <form className="card" onSubmit={submit}>
        <h1>Choisir mon mot de passe</h1>
        <div className="field"><label htmlFor="a">Nouveau mot de passe</label><input id="a" type="password" autoComplete="new-password" required minLength={10} value={pw} onChange={(e) => setPw(e.target.value)} /></div>
        <div className="field"><label htmlFor="b">Confirmer</label><input id="b" type="password" autoComplete="new-password" required value={pw2} onChange={(e) => setPw2(e.target.value)} /></div>
        {err && <p role="alert" className="error">{err}</p>}
        <button className="btn primary" disabled={busy}>Enregistrer et entrer</button>
      </form>
    </main>
  );
}
