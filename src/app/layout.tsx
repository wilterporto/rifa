import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'RifaCloud - Plataforma Inteligente de Rifas',
  description:
    'RifaCloud: Crie, compartilhe e gerencie rifas digitais com comprovação automática, links compartilháveis e total transparência.',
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
