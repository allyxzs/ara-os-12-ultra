import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = {
  title: 'Ara OS 12 ULTRA',
  description:
    'Uma equipe de inteligências. Um universo de possibilidades. Workspace multiagente com criação visual e memória local.',
  icons: { icon: { url: '/favicon.png?v=12.2.1', type: 'image/png', sizes: '128x128' } },
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
