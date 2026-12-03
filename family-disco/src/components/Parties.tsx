'use client';
import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase/client';
import { toEmbed } from '@/lib/embed';
import { useApp } from './Providers';

export type PartyView = {
  id: string; title: string; starts_at: string; location: string | null; theme: string | null; info: string | null;
  rsvp: { yes: string[]; maybe: number; no: number; mine: string | null };
  options: { id: string; label: string; votes: number }[]; myVote: string | null;
  ideas: { id: string; body: string }[]; tracks: { id: string; title: string; url: string }[];
};

function Countdown({ to }: { to: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  if (now === null) return <div className="cd" aria-hidden="true" />;
  const d = Math.max(0, new Date(to).getTime() - now); const u = [['j', 86400000], ['h', 3600000], ['min', 60000], ['s', 1000]] as const;
  return (<div className="cd" role="timer" aria-label="Compte à rebours">{d === 0 ? <b>C’est le grand soir !</b> : u.map(([l, ms], k) => <span key={l}><b>{String(Math.floor(d / ms) % (k === 0 ? 1e6 : k === 1 ? 24 : 60)).padStart(2, '0')}</b>{l}</span>)}</div>);
}

export function Parties({ parties }: { parties: PartyView[] }) {
  const router = useRouter(); const { confetti } = useApp();
  const [err, setErr] = useState('');
  const sb = supabaseBrowser();
  async function run(p: PromiseLike<{ error: { message: string } | null }>, boom = false) {
    const { error } = await p; if (error) setErr(error.message); else { setErr(''); if (boom) confetti(undefined, undefined, 80); router.refresh(); }
  }
  async function uid() { return (await sb.auth.getUser()).data.user!.id; }
  const submit = (fn: (v: FormData) => Promise<void>) => async (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = e.currentTarget; await fn(new FormData(f)); f.reset(); };

  return (
    <div className="invites">
      {err && <p role="alert" className="error">{err}</p>}
      {parties.map((p) => (
        <article key={p.id} className="invite">
          <header>
            <div className="sub" style={{ color: 'var(--gold)' }}>Vous êtes invités</div>
            <h2 className="neon">{p.title}</h2>
            <p>{new Date(p.starts_at).toLocaleString('fr-FR', { dateStyle: 'full', timeStyle: 'short' })}{p.location ? ` · ${p.location}` : ''}</p>
            {p.theme && <div className="chips"><span className="chip">Thème : {p.theme}</span></div>}
            <Countdown to={p.starts_at} />
          </header>
          {p.info && <section><h3>Informations pratiques</h3><p style={{ whiteSpace: 'pre-line' }}>{p.info}</p></section>}
          <section><h3>Serez-vous là ?</h3>
            <div className="row">{([['yes', 'Je viens'], ['maybe', 'Peut-être'], ['no', 'Je ne peux pas']] as const).map(([s, l]) => (
              <button key={s} className="btn small" aria-pressed={p.rsvp.mine === s} onClick={async () => run(sb.from('party_rsvps').upsert({ party_id: p.id, profile_id: await uid(), status: s }), s === 'yes')}>{l}</button>))}</div>
            <p className="muted" style={{ marginTop: 8 }}>{p.rsvp.yes.length} présent{p.rsvp.yes.length > 1 ? 's' : ''}{p.rsvp.yes.length ? ` : ${p.rsvp.yes.join(', ')}` : ''} · {p.rsvp.maybe} peut-être · {p.rsvp.no} absent{p.rsvp.no > 1 ? 's' : ''}</p>
          </section>
          <section><h3>Vote pour le thème</h3>
            {p.options.map((o) => (
              <div key={o.id} className="check" style={{ marginBottom: 6 }}>
                <input type="radio" id={`o${o.id}`} name={`t${p.id}`} checked={p.myVote === o.id} onChange={async () => run(sb.from('party_theme_votes').upsert({ party_id: p.id, voter_id: await uid(), option_id: o.id }))} />
                <label htmlFor={`o${o.id}`}>{o.label} <span className="muted">({o.votes})</span></label>
              </div>))}
            {!p.options.length && <p className="muted">Aucune proposition de thème.</p>}
            <form className="row" onSubmit={submit(async (f) => run(sb.from('party_theme_options').insert({ party_id: p.id, label: String(f.get('l')), proposed_by: await uid() })))}>
              <input name="l" required maxLength={80} placeholder="Proposer un thème" aria-label="Proposer un thème" style={{ flex: 1, minWidth: 160 }} /><button className="btn small">Proposer</button></form>
          </section>
          <section><h3>Suggestions de déguisements</h3>
            <ul>{p.ideas.map((i) => <li key={i.id}>{i.body}</li>)}</ul>
            <form className="row" onSubmit={submit(async (f) => run(sb.from('party_ideas').insert({ party_id: p.id, body: String(f.get('b')), author_id: await uid() })))}>
              <input name="b" required maxLength={140} placeholder="Une idée de déguisement" aria-label="Idée de déguisement" style={{ flex: 1, minWidth: 160 }} /><button className="btn small">Suggérer</button></form>
          </section>
          <section><h3>Playlist collaborative</h3>
            <ul>{p.tracks.map((t) => <li key={t.id}><a href={t.url} target="_blank" rel="noopener noreferrer">{t.title}</a></li>)}</ul>
            <form className="row" onSubmit={submit(async (f) => {
              const url = String(f.get('u')); if (!toEmbed(url)) { setErr('Seuls les liens YouTube, Spotify ou Deezer sont acceptés.'); return; }
              await run(sb.from('party_tracks').insert({ party_id: p.id, title: String(f.get('t')), url, added_by: await uid() }));
            })}>
              <input name="t" required maxLength={80} placeholder="Titre / artiste" aria-label="Titre du morceau" style={{ flex: 1, minWidth: 140 }} />
              <input name="u" required type="url" placeholder="Lien YouTube, Spotify ou Deezer" aria-label="Lien du morceau" style={{ flex: 2, minWidth: 200 }} /><button className="btn small">Ajouter</button></form>
          </section>
        </article>
      ))}
    </div>
  );
}
