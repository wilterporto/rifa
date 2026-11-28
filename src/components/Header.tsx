'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { User, LogOut, Settings, ChevronDown, Menu } from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import { formatDateTime } from '@/lib/utils';

interface UserData {
  id: string;
  name: string;
  email: string;
  role: string;
  tenantId: string | null;
  lastLoginAt: string | null;
}

interface HeaderProps {
  user?: UserData | null;
  onToggleMobileMenu?: () => void;
}

export default function Header({ user: initialUser, onToggleMobileMenu }: HeaderProps) {
  const router = useRouter();
  const [user, setUser] = useState<UserData | null>(initialUser || null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!initialUser) {
      fetch('/api/auth/me')
        .then((res) => (res.ok ? res.json() : { user: null }))
        .then((data) => {
          if (data.user) setUser(data.user);
        })
        .catch(() => {});
    }
  }, [initialUser]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/login');
      router.refresh();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between px-4 sm:px-6 py-3 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
      <div className="flex items-center space-x-2 sm:space-x-3">
        {/* Botão de Menu Hambúrguer visível apenas em telas móveis */}
        {onToggleMobileMenu && (
          <button
            onClick={onToggleMobileMenu}
            className="md:hidden p-2 -ml-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Abrir menu de navegação"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}

        <h1 className="text-sm sm:text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0"></span>
          <span className="truncate">Painel Administrativo</span>
        </h1>
      </div>

      <div className="flex items-center space-x-2 sm:space-x-4">
        {/* Alternador de tema claro e escuro */}
        <ThemeToggle />

        {/* Canto superior direito com nome, menu de perfil e data/hora do último acesso */}
        {user ? (
          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="flex items-center space-x-2 sm:space-x-3 p-1 sm:p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-right"
              aria-expanded={menuOpen}
              aria-haspopup="true"
            >
              {/* Nome do usuário e último acesso (visível em todos os dispositivos) */}
              <div className="flex flex-col items-end max-w-[130px] sm:max-w-[200px]">
                <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1 truncate w-full justify-end">
                  <span className="truncate">{user.name}</span>
                  {user.role === 'SUPERADMIN' && (
                    <span className="text-[9px] px-1 py-0.2 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 font-bold uppercase shrink-0">
                      Super
                    </span>
                  )}
                </span>
                {/* Data e hora do último acesso exibida logo abaixo do nome */}
                <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
                  {formatDateTime(user.lastLoginAt)}
                </span>
              </div>

              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xs sm:text-sm shadow-sm ring-2 ring-emerald-500/20 shrink-0">
                {user.name.charAt(0).toUpperCase()}
              </div>

              <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 py-1.5 z-50 animate-in fade-in zoom-in-95 duration-100">
                <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800">
                  <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                    {user.name}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {user.email}
                  </p>
                  <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold mt-1">
                    Último acesso: {formatDateTime(user.lastLoginAt)}
                  </p>
                </div>

                <Link
                  href="/admin/perfil"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center space-x-2 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <User className="w-4 h-4 text-emerald-500" />
                  <span>Meu Perfil</span>
                </Link>

                <div className="border-t border-slate-100 dark:border-slate-800 my-1"></div>

                <button
                  onClick={handleLogout}
                  className="w-full flex items-center space-x-2 px-4 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sair do Sistema</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-800 animate-pulse"></div>
        )}
      </div>
    </header>
  );
}
