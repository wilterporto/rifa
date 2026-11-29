'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Ticket,
  Trophy,
  FileSpreadsheet,
  ShieldAlert,
  Building2,
  ExternalLink,
  UserCheck,
  Sparkles,
  BookOpen,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface SidebarProps {
  userRole?: string;
  isMobile?: boolean;
  onClose?: () => void;
}

export default function Sidebar({
  userRole = 'ADMIN',
  isMobile = false,
  onClose,
}: SidebarProps) {
  const pathname = usePathname();

  const isSuperadmin = userRole === 'SUPERADMIN';

  const menuItems = [
    {
      title: 'Visão Geral',
      href: '/admin',
      icon: LayoutDashboard,
      superadminOnly: false,
      tenantAdminOnly: true,
    },
    {
      title: 'Gerenciar Rifas',
      href: '/admin/rifas',
      icon: Sparkles,
      superadminOnly: false,
      tenantAdminOnly: true,
    },
    {
      title: 'Bilhetes & Comprovantes',
      href: '/admin/bilhetes',
      icon: Ticket,
      superadminOnly: false,
      tenantAdminOnly: true,
    },
    {
      title: 'Sala de Sorteio',
      href: '/admin/sorteio',
      icon: Trophy,
      superadminOnly: false,
      tenantAdminOnly: true,
    },
    {
      title: 'Importação Excel',
      href: '/admin/importar',
      icon: FileSpreadsheet,
      superadminOnly: false,
      tenantAdminOnly: true,
    },
    {
      title: 'Manual de Uso',
      href: '/admin/manual',
      icon: BookOpen,
      superadminOnly: false,
      tenantAdminOnly: true,
    },
    {
      title: 'Meu Perfil',
      href: '/admin/perfil',
      icon: UserCheck,
      superadminOnly: false,
      tenantAdminOnly: false,
    },
    // Menus visíveis exclusivamente para o Superadmin
    {
      title: 'Auditoria do Sistema',
      href: '/admin/auditoria',
      icon: ShieldAlert,
      superadminOnly: true,
      tenantAdminOnly: false,
    },
    {
      title: 'Tenants & Organizações',
      href: '/admin/tenants',
      icon: Building2,
      superadminOnly: true,
      tenantAdminOnly: false,
    },
  ];

  return (
    <aside className="w-64 bg-slate-900 text-slate-200 h-full min-h-screen flex flex-col border-r border-slate-800 select-none">
      {/* Brand Header */}
      <div className="p-5 sm:p-6 border-b border-slate-800 flex items-center justify-between">
        <Link
          href="/admin"
          onClick={onClose}
          className="flex items-center space-x-3 group"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-400 flex items-center justify-center text-white shadow-lg shadow-emerald-500/20 group-hover:scale-105 transition-transform">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <div className="font-bold text-white text-base tracking-tight leading-tight">
              RifaCloud
            </div>
            <div className="text-[11px] text-emerald-400 font-medium">
              Gestão de Rifas
            </div>
          </div>
        </Link>

        {isMobile && (
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            aria-label="Fechar menu"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <div className="flex-1 py-6 px-4 space-y-1 overflow-y-auto">
        <div className="px-3 mb-2 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
          Administração
        </div>

        {menuItems
          .filter((item) => {
            if (item.superadminOnly && !isSuperadmin) return false;
            if (item.tenantAdminOnly && isSuperadmin) return false;
            return true;
          })
          .map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={cn(
                  'flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all group',
                  isActive
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                )}
              >
                <div className="flex items-center space-x-3">
                  <Icon
                    className={cn(
                      'w-5 h-5 transition-colors',
                      isActive ? 'text-white' : 'text-slate-400 group-hover:text-emerald-400'
                    )}
                  />
                  <span>{item.title}</span>
                </div>
                {item.superadminOnly && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold uppercase tracking-wider">
                    Super
                  </span>
                )}
              </Link>
            );
          })}

        {!isSuperadmin && (
          <>
            <div className="pt-6 px-3 mb-2 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Público
            </div>

            <Link
              href="/"
              target="_blank"
              onClick={onClose}
              className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:bg-slate-800/80 hover:text-white transition-all group border border-slate-800/60"
            >
              <div className="flex items-center space-x-3">
                <ExternalLink className="w-5 h-5 text-emerald-400" />
                <span>Página da Rifa</span>
              </div>
              <span className="text-[10px] text-slate-500 group-hover:text-slate-400">
                Abrir
              </span>
            </Link>
          </>
        )}
      </div>

      {/* Footer / Version */}
      <div className="p-4 border-t border-slate-800 text-xs text-slate-400 flex items-center justify-between">
        <span className="font-semibold text-slate-300">RifaCloud</span>
        <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-400 font-mono">
          v1.0.0
        </span>
      </div>
    </aside>
  );
}
