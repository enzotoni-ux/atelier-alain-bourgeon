'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';
import { useApp } from './Providers';

export type Q = { id: string; prompt: string; options: string[]; answer: number; image?: string };
type Board = { display_name: string; best: number; plays: number };
const LIMIT = 20000;

export function Quiz({ questions, board: initial }: { questions: Q[]; board: Board[] }) {
  const { confetti, play, sfx, setSfx } = useApp();
  const [deck, setDeck] = useState<Q[]>([]); const [i, setI] = useState(0);
  const [phase, setPhase] = useState<'idle' | 'ask' | 'reveal' | 'end'>('idle');
  const [left, setLeft] = useState(LIMIT); const [chosen, setChosen] = useState<number | null>(null);
  const answers = useRef<{ q: string; a: number; ms: number }[]>([]); const t0 = useRef(0);
  const [res, setRes] = useState<{ score: number; correct: number; total: number } | null>(null);
  const [board, setBoard] = useState(initial);

  const answer = useCallback((idx: number) => { // idx = -1 : temps écoulé
    if (phase !== 'ask') return;
    const ms = Math.min(LIMIT, Math.round(performance.now() - t0.current));
    const q = deck[i]; answers.current.push({ q: q.id, a: idx, ms });
    setChosen(idx); setPhase('reveal'); play(idx === q.answer ? 'good' : 'bad');
  }, [phase, deck, i, play]);

  useEffect(() => { // chronomètre
    if (phase !== 'ask') return;
    t0.current = performance.now(); setLeft(LIMIT);
    const id = setInterval(() => { const l = LIMIT - (performance.now() - t0.current); if (l <= 0) { clearInterval(id); answer(-1); } else setLeft(l); }, 100);
    return () => clearInterval(id);
  }, [phase, i]); // eslint-disable-line react-hooks/exhaustive-deps

  function start() {
    const d = [...questions].sort(() => Math.random() - 0.5).slice(0, 10);
    answers.current = []; setDeck(d); setI(0); setChosen(null); setRes(null); setPhase('ask');
  }
  async function next() {
    if (i + 1 < deck.length) { setI(i + 1); setChosen(null); setPhase('ask'); return; }
    setPhase('end');
    const sb = supabaseBrowser();
    const { data } = await sb.rpc('submit_quiz', { answers: answers.current.map((a) => ({ q: a.q, a: a.a, ms: a.ms })) });
    const r = Array.isArray(data) ? data[0] : data; setRes(r);
    if (r && r.correct / Math.max(1, r.total) >= 0.7) { play('win'); confetti(undefined, undefined, 220); setTimeout(() => confetti(innerWidth * 0.25, innerHeight * 0.3), 400); setTimeout(() => confetti(innerWidth * 0.75, innerHeight * 0.3), 700); }
    const { data: b } = await sb.rpc('quiz_leaderboard'); if (b) setBoard(b as Board[]);
  }
  const q = deck[i];
  return (
    <div className="quiz">
      <div className="card">
        {phase === 'idle' && (
          <div style={{ textAlign: 'center' }}>
            <p>{questions.length} question{questions.length > 1 ? 's' : ''} disponible{questions.length > 1 ? 's' : ''}. 10 questions maximum, 20 secondes chacune : plus vous répondez vite, plus vous marquez.</p>
            <button className="btn primary" onClick={start}>Lancer le quiz</button>
            <div className="check" style={{ justifyContent: 'center', marginTop: 14 }}><input id="sfx" type="checkbox" checked={sfx} onChange={(e) => setSfx(e.target.checked)} /><label htmlFor="sfx">Effets sonores (facultatif)</label></div>
          </div>
        )}
        {(phase === 'ask' || phase === 'reveal') && q && (
          <>
            <div className="sub">Question {i + 1} / {deck.length}</div>
            <div className="timer" role="timer" aria-label={`${Math.ceil(left / 1000)} secondes restantes`}><i style={{ width: `${(left / LIMIT) * 100}%`, background: left < 5000 ? 'var(--pink)' : 'var(--cyan)' }} /></div>
            <h2 style={{ marginTop: 14 }}>{q.prompt}</h2>
            {q.image && <img className="qimg" src={q.image} alt="Illustration de la question" />}
            <div className="opts">{q.options.map((o, k) => (
              <button key={k} className={`opt${phase === 'reveal' ? (k === q.answer ? ' good' : k === chosen ? ' bad' : '') : ''}`} disabled={phase === 'reveal'} onClick={() => answer(k)}>{o}</button>))}</div>
            {phase === 'reveal' && <div className="row" style={{ marginTop: 14 }}><p role="status" style={{ margin: 0 }}>{chosen === q.answer ? 'Bonne réponse !' : chosen === -1 ? 'Temps écoulé.' : 'Raté.'}</p><button className="btn primary" onClick={next} autoFocus>{i + 1 < deck.length ? 'Question suivante' : 'Voir mon score'}</button></div>}
          </>
        )}
        {phase === 'end' && (
          <div style={{ textAlign: 'center' }} aria-live="polite">
            {!res ? <p>Calcul du score…</p> : <>
              <h2 className="neon">{res.score} points</h2><p>{res.correct} bonne{res.correct > 1 ? 's' : ''} réponse{res.correct > 1 ? 's' : ''} sur {res.total}.</p>
              <button className="btn primary" onClick={start}>Rejouer</button></>}
          </div>
        )}
      </div>
      <aside className="card" aria-labelledby="lb-h">
        <h2 id="lb-h">Classement familial</h2>
        {board.length ? <ol className="board">{board.map((b, k) => <li key={k}><span>{k + 1}. {b.display_name}</span><b>{b.best}</b></li>)}</ol> : <p className="muted">Personne n’a encore joué.</p>}
      </aside>
    </div>
  );
}
