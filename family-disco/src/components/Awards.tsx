'use client';
import { useEffect, useState } from 'react';
import type { VoteCategory } from '@/lib/types';
import { supabaseBrowser } from '@/lib/supabase/client';
import { useApp } from './Providers';

export type Cand = { id: string; label: string; img?: string };
type R = { media_id: string | null; person_id: string | null; votes: number };

export function Awards({ categories, people, photos, mine: initialMine }: { categories: VoteCategory[]; people: Cand[]; photos: Cand[]; mine: Record<string, string> }) {
  const { confetti, play } = useApp();
  const [results, setResults] = useState<Record<string, R[]>>({}); const [mine, setMine] = useState(initialMine); const [sel, setSel] = useState<Record<string, string>>({});
  const [revealed, setRevealed] = useState<Record<string, number>>({}); const [msg, setMsg] = useState('');
  const closed = categories.filter((c) => !c.is_open);

  useEffect(() => { const sb = supabaseBrowser();
    closed.forEach(async (c) => { const { data } = await sb.rpc('vote_results', { cat: c.id }); setResults((r) => ({ ...r, [c.id]: (data ?? []) as R[] })); });
  }, [categories]); // eslint-disable-line react-hooks/exhaustive-deps

  async function vote(c: VoteCategory) {
    const id = sel[c.id]; if (!id) return;
    const sb = supabaseBrowser(); const { data: { user } } = await sb.auth.getUser(); if (!user) return;
    const { error } = await sb.from('votes').upsert({ category_id: c.id, voter_id: user.id, media_id: c.target === 'media' ? id : null, person_id: c.target === 'person' ? id : null });
    if (error) { setMsg('Vote impossible (catégorie fermée ?).'); return; }
    setMine({ ...mine, [c.id]: id }); setMsg(`Vote enregistré pour « ${c.label} ».`); play('good'); confetti(undefined, undefined, 50);
  }
  const cand = (c: VoteCategory) => (c.target === 'person' ? people : photos);
  const name = (c: VoteCategory, r: R) => cand(c).find((x) => x.id === (r.person_id ?? r.media_id))?.label ?? '—';
  function reveal(c: VoteCategory) { // 3e, 2e puis 1re place
    const n = (revealed[c.id] ?? 0) + 1; setRevealed({ ...revealed, [c.id]: n });
    if (n >= Math.min(3, (results[c.id] ?? []).length)) { play('win'); confetti(undefined, innerHeight * 0.35, 200); } else play('tick');
  }
  return (
    <>
      <p role="status" className="ok">{msg}</p>
      <section aria-labelledby="vote-h"><h2 id="vote-h">Votes en cours</h2>
        <div className="grid">{categories.filter((c) => c.is_open).map((c) => (
          <div key={c.id} className="card">
            <h3>{c.label}</h3>
            <label htmlFor={`v${c.id}`}>Votre choix</label>
            <select id={`v${c.id}`} value={sel[c.id] ?? mine[c.id] ?? ''} onChange={(e) => setSel({ ...sel, [c.id]: e.target.value })}>
              <option value="">— choisir —</option>{cand(c).map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
            </select>
            <div className="row" style={{ marginTop: 10 }}><button className="btn small primary" onClick={() => vote(c)} disabled={!sel[c.id]}>{mine[c.id] ? 'Modifier mon vote' : 'Voter'}</button>{mine[c.id] && <span className="chip">Vote enregistré</span>}</div>
          </div>))}
          {!categories.some((c) => c.is_open) && <p className="muted">Aucun vote ouvert pour le moment.</p>}
        </div>
      </section>
      <section style={{ marginTop: 44 }} aria-labelledby="cer-h"><h2 id="cer-h">La cérémonie</h2>
        {!closed.length && <p className="muted">Les résultats seront dévoilés quand l’administrateur clôturera une catégorie.</p>}
        {closed.map((c) => {
          const top = (results[c.id] ?? []).slice(0, 3); const n = revealed[c.id] ?? 0;
          return (
            <div key={c.id} className="stage">
              <div className="spots" aria-hidden="true"><i /><i /><i /></div>
              <h3>{c.label}</h3>
              {!top.length ? <p className="muted">Aucun vote enregistré.</p> : (
                <div className="podium">
                  {[1, 0, 2].map((rank) => { const r = top[rank]; if (!r) return <div key={rank} />; const shown = n >= top.length - rank; const img = cand(c).find((x) => x.id === (r.person_id ?? r.media_id))?.img;
                    return (<div key={rank} className={`step s${rank + 1}${shown ? ' show' : ''}`}>
                      <div className="trophy" aria-hidden="true">{rank === 0 ? '🏆' : rank === 1 ? '🥈' : '🥉'}</div>
                      {shown ? <>{img && <img src={img} alt="" />}<strong>{name(c, r)}</strong><small>{r.votes} voix</small></> : <strong>?</strong>}
                      <div className="block">{rank + 1}</div></div>); })}
                </div>)}
              {top.length > 0 && n < top.length && <button className="btn gold" onClick={() => reveal(c)}>{n === 0 ? 'Ouvrir l’enveloppe' : 'Révéler la suite'}</button>}
            </div>);
        })}
      </section>
    </>
  );
}
