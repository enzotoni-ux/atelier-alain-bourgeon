'use client';
import { useState, type FormEvent } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';
import { isConfigured } from '@/lib/env';

export default function Login() {
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [msg, setMsg] = useState<{ t: 'error' | 'ok'; s: string } | null>(null); const [busy, setBusy] = useState(false);

  async function signIn(e: FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(null);
    const { error } = await supabaseBrowser().auth.signInWithPassword({ email, password });
    if (error) { setMsg({ t: 'error', s: 'Connexion impossible : e-mail ou mot de passe incorrect.' }); setBusy(false); return; }
    location.assign('/');
  }
  async function reset() {
    if (!email) { setMsg({ t: 'error', s: 'Saisissez d’abord votre e-mail ci-dessus.' }); return; }
    setBusy(true);
    await supabaseBrowser().auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/auth/confirm?next=/set-password` });
    setBusy(false); setMsg({ t: 'ok', s: 'Si cette adresse est invitée, un lien de réinitialisation vient d’être envoyé.' });
  }
  return (
    <main id="main" className="auth">
      <form className="card" onSubmit={signIn}>
        <h1 className="neon">Family Disco Club</h1>
        <p className="muted" style={{ textAlign: 'center', margin: '0 auto 20px' }}>Espace privé sur invitation.</p>
        {!isConfigured && <p className="notice">Supabase n’est pas encore configuré (voir README).</p>}
        <div className="field"><label htmlFor="em">E-mail</label><input id="em" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div className="field"><label htmlFor="pw">Mot de passe</label><input id="pw" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        {msg && <p role="alert" className={msg.t}>{msg.s}</p>}
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <button className="btn primary" disabled={busy || !isConfigured}>Se connecter</button>
          <button type="button" className="btn small" onClick={reset} disabled={busy || !isConfigured}>Mot de passe oublié</button>
        </div>
      </form>
    </main>
  );
}
