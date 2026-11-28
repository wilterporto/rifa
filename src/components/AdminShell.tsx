'use client';

import React, { useState } from 'react';
import Sidebar from './Sidebar';
import Header from './Header';

interface AdminShellProps {
  session: any;
  children: React.ReactNode;
}

export default function AdminShell({ session, children }: AdminShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
      {/* Sidebar Desktop (fixa e visível a partir de telas médias md:) */}
      <div className="hidden md:flex shrink-0">
        <Sidebar userRole={session.role} />
      </div>

      {/* Drawer Off-Canvas para Celulares e Tablets (md:hidden) */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex animate-in fade-in duration-200">
          {/* Backdrop escurecido */}
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />

          {/* Conteúdo da Sidebar deslizante */}
          <div className="relative flex flex-col w-72 max-w-[85vw] bg-slate-900 text-white z-10 shadow-2xl animate-in slide-in-from-left duration-200">
            <Sidebar
              userRole={session.role}
              isMobile
              onClose={() => setMobileMenuOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Conteúdo com Header no topo */}
      <div className="flex-1 flex flex-col min-w-0">
        <Header
          user={session}
          onToggleMobileMenu={() => setMobileMenuOpen(true)}
        />
        <main className="flex-1 p-3.5 sm:p-6 md:p-8 max-w-7xl w-full mx-auto animate-in fade-in duration-200">
          {children}
        </main>
      </div>
    </div>
  );
}
