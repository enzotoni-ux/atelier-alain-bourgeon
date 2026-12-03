'use client';
import { useEffect, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';
import { DEFAULT_TEXTS } from '@/lib/texts';

export function Texts() {
  const sb = supabaseBrowser(); const [vals, setVals] = useState<Record<string, string>>({}); const [msg, setMsg] = useState('');
  useEffect(() => { sb.from('site_texts').select('key,value').then(({ data }: { data: { key: string; value: string }[] | null }) => setVals(Object.fromEntries((data ?? []).map((r) => [r.key, r.value])))); }, [sb]);
  async function save(key: string, v: string) {
    const { error } = v.trim() ? await sb.from('site_texts').upsert({ key, value: v }) : await sb.from('site_texts').delete().eq('key', key);
    setMsg(error ? error.message : v.trim() ? `« ${key} » enregistré.` : `« ${key} » : texte d’origine rétabli.`);
  }
  return (
    <section className="adm-sec"><h2>Textes du site</h2><p className="muted">Laissez un champ vide pour rétablir le texte d’origine (affiché en grisé).</p>{msg && <p role="status" className="ok">{msg}</p>}
      {Object.entries(DEFAULT_TEXTS).map(([k, d]) => (
        <div className="field" key={k}><label htmlFor={`t-${k}`}>{k}</label>
          <textarea id={`t-${k}`} rows={2} placeholder={d} value={vals[k] ?? ''} onChange={(e) => setVals({ ...vals, [k]: e.target.value })} onBlur={(e) => save(k, e.target.value)} /></div>))}
    </section>
  );
}
