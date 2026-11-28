'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { User, LogOut, Settings, ChevronDown, ShieldCheck } from 'lucide-react';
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

export default function Header({ user: initialUser }: { user?: UserData | null }) {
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
    <header className="sticky top-0 z-30 flex items-center justify-between px-6 py-3 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
      <div className="flex items-center space-x-3">
        <h1 className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
          Painel de Controle
        </h1>
      </div>

      <div className="flex items-center space-x-4">
        {/* Alternador de tema claro e escuro */}
        <ThemeToggle />

        {/* Canto superior direito com nome, menu de perfil e data/hora do último acesso */}
        {user ? (
          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="flex items-center space-x-3 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-right"
              aria-expanded={menuOpen}
              aria-haspopup="true"
            >
              <div className="hidden sm:flex flex-col items-end">
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  {user.name}
                  {user.role === 'SUPERADMIN' && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 font-bold uppercase">
                      Superadmin
                    </span>
                  )}
                </span>
                {/* Data e hora do último acesso exibida logo abaixo do nome */}
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Último acesso: {formatDateTime(user.lastLoginAt)}
                </span>
              </div>

              <div className="w-9 h-9 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-sm shadow-sm ring-2 ring-emerald-500/20">
                {user.name.charAt(0).toUpperCase()}
              </div>

              <ChevronDown className="w-4 h-4 text-slate-400" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-700/60 sm:hidden">
                  <p className="text-sm font-medium text-slate-900 dark:text-white">{user.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Último acesso: {formatDateTime(user.lastLoginAt)}
                  </p>
                </div>

                <div className="px-4 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Minha Conta
                </div>

                <Link
                  href="/admin/perfil"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center px-4 py-2.5 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/70 transition-colors"
                >
                  <User className="w-4 h-4 mr-3 text-slate-500 dark:text-slate-400" />
                  Cadastro / Meu Perfil
                </Link>

                {user.role === 'SUPERADMIN' && (
                  <Link
                    href="/admin/tenants"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center px-4 py-2.5 text-sm text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30 transition-colors"
                  >
                    <ShieldCheck className="w-4 h-4 mr-3 text-amber-500" />
                    Gerenciamento Superadmin
                  </Link>
                )}

                <div className="my-1 border-t border-slate-100 dark:border-slate-700/60" />

                <button
                  onClick={handleLogout}
                  className="w-full flex items-center px-4 py-2.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                >
                  <LogOut className="w-4 h-4 mr-3 text-red-500" />
                  Sair do Sistema
                </button>
              </div>
            )}
          </div>
        ) : (
          <Link
            href="/login"
            className="text-sm font-medium px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors"
          >
            Entrar
          </Link>
        )}
      </div>
    </header>
  );
}
