import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = {
  title: 'Ara OS 12 ULTRA',
  description:
    'Uma equipe de inteligências. Um universo de possibilidades. Workspace multiagente com criação visual e memória local.',
  icons: { icon: '/favicon.png' },
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
