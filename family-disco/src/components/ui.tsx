import Link from 'next/link';
import type { ReactNode } from 'react';

export function PageHead({ kicker, title, intro }: { kicker?: string; title: string; intro?: string }) {
  return (
    <header className="page-head">
      {kicker && <div className="sub">{kicker}</div>}
      <h1 className="neon">{title}</h1>
      {intro && <p className="muted">{intro}</p>}
    </header>
  );
}

/** État vide : on n'invente jamais de contenu familial, on explique comment l'ajouter. */
export function Empty({ title, children, admin }: { title: string; children?: ReactNode; admin?: string }) {
  return (
    <div className="empty">
      <h3>{title}</h3>
      {children && <p style={{ margin: '0 auto 14px' }}>{children}</p>}
      {admin && <Link className="btn small" href={admin}>Ajouter dans l’administration</Link>}
    </div>
  );
}
