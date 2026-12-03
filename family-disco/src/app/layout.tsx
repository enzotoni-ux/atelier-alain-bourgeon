import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Providers } from '@/components/Providers';
import './globals.css';
import './features.css';

export const metadata: Metadata = {
  title: 'Family Disco Club',
  description: 'Espace familial privé.',
  robots: { index: false, follow: false, noarchive: true, noimageindex: true },
};
export const viewport: Viewport = { themeColor: '#10091c', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" data-motion="full">
      <body>
        <a className="skip" href="#main">Aller au contenu</a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
