import type { ReactNode } from 'react';

const P: Record<string, ReactNode> = {
  home: <><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c3 3 3 14 0 17M12 3.5c-3 3-3 14 0 17M6 6.5c4 1.5 8 1.5 12 0M6 17.5c4-1.5 8-1.5 12 0" /></>,
  soirees: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="3" /><path d="M12 3a9 9 0 0 1 9 9" opacity=".5" /></>,
  famille: <><circle cx="8" cy="8.5" r="3" /><circle cx="17" cy="9.5" r="2.4" /><path d="M2.5 20c0-3.6 2.5-6 5.5-6s5.5 2.4 5.5 6M14.5 14.4c.8-.3 1.6-.4 2.5-.4 2.4 0 4.5 1.9 4.5 5" /></>,
  deguisements: <><path d="M3 9c0-2 2-3.5 9-3.5S21 7 21 9c0 4-3 8-5.5 8-1.4 0-2-1.3-3.5-1.3S9.900 17 8.500 17C6 17 3 13 3 9Z" /><circle cx="8.500" cy="10" r="1.600" /><circle cx="15.500" cy="10" r="1.600" /></>,
  cinema: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 9h18M7 5l2.500 4M12 5l2.500 4M17 5l2.500 4" /></>,
  dossiers: <><path d="M3 7a2 2 0 0 1 2-2h4l2 2.500h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" /><path d="M8 14h8" /></>,
  souvenirs: <><path d="M4 9h16v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1ZM3 6h18v3H3Z" /><path d="M12 6v14M9 6c-3-3 0-4 3 0 3-4 6-3 3 0" /></>,
  quiz: <><circle cx="12" cy="12" r="9" /><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.400-1 .9-1 1.700M12 17h.01" /></>,
  fetes: <><path d="M4 21 9 8l7 7Z" /><path d="M13 4v2M18 8l-1.500 1M19 14h2M15 2.500l.5 1.500" /></>,
  awards: <><path d="M7 4h10v5a5 5 0 0 1-10 0ZM7 6H4c0 3 1 4.500 3 5M17 6h3c0 3-1 4.500-3 5M12 14v4M8 21h8M9.500 18h5" /></>,
  photobooth: <><rect x="3" y="7" width="18" height="13" rx="2.500" /><circle cx="12" cy="13.500" r="3.500" /><path d="M8 7l1.500-3h5L16 7" /></>,
  jukebox: <><path d="M5 21V10a7 7 0 0 1 14 0v11Z" /><circle cx="12" cy="12" r="3" /><path d="M8 18h8" /></>,
  admin: <><path d="M12 3 4 6v6c0 4.500 3.400 7.800 8 9 4.600-1.200 8-4.500 8-9V6Z" /><path d="m9 12 2 2 4-4" /></>,
  motion: <><path d="M13 2 4 14h7l-1 8 9-12h-7Z" /></>,
  out: <><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 8l-4 4 4 4M6 12h10" /></>,
};

export function Icon({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {P[name] ?? P.home}
    </svg>
  );
}
