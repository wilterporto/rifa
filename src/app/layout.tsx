import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Grande Rifa das Cidades Brasileiras - 200 Nomes',
  description:
    'Participe da Grande Rifa temática das 200 Cidades Brasileiras. Apenas R$ 20,00 com 4 prêmios imperdíveis!',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body className="antialiased min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
        {children}
      </body>
    </html>
  );
}
