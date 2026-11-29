'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Ticket,
  Trophy,
  Users,
  DollarSign,
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  FileSpreadsheet,
  Eye,
  Building2,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { formatCurrency, formatDateTime } from '@/lib/utils';

export default function AdminDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState<string | null>(null);

  // Dados do Dashboard de Tenant (ADMIN)
  const [data, setData] = useState<{
    counts: { total: number; disponivel: number; reservado: number; pago: number };
    recentPending: any[];
  } | null>(null);

  // Dados do Dashboard Geral (SUPERADMIN)
  const [superadminData, setSuperadminData] = useState<{
    totalTenants: number;
    totalTickets: number;
    soldTickets: number;
    salesPercent: number;
  } | null>(null);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      setLoading(true);

      // 1. Obter informações do usuário logado
      const meRes = await fetch('/api/auth/me');
      const meJson = await meRes.json();
      const role = meJson.user?.role || 'ADMIN';
      setUserRole(role);

      if (role === 'SUPERADMIN') {
        // Carrega métricas consolidadas dos tenants para o Superadmin
        const tenantsRes = await fetch('/api/superadmin/tenants?page=1');
        if (tenantsRes.ok) {
          const tenantsJson = await tenantsRes.json();
          const list = tenantsJson.tenants || [];
          const totalTenants = tenantsJson.pagination?.totalItems || list.length;
          const totalTickets = list.reduce((acc: number, t: any) => acc + (t.stats?.totalTickets || 0), 0);
          const soldTickets = list.reduce((acc: number, t: any) => acc + (t.stats?.soldTickets || 0), 0);
          const salesPercent = totalTickets > 0 ? Number(((soldTickets / totalTickets) * 100).toFixed(1)) : 0;
          setSuperadminData({ totalTenants, totalTickets, soldTickets, salesPercent });
        }
      } else {
        // Carrega dados de bilhetes e reservas da rifa do tenant
        const res = await fetch('/api/admin/bilhetes?status=RESERVADO&page=1');
        const json = await res.json();
        setData({
          counts: json.counts || { total: 200, disponivel: 200, reservado: 0, pago: 0 },
          recentPending: json.items || [],
        });
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // Se for SUPERADMIN, exibe o painel de governança da plataforma
  if (userRole === 'SUPERADMIN') {
    return (
      <div className="space-y-8">
        {/* Top Greeting Superadmin */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 mb-2">
              <Building2 className="w-3.5 h-3.5" />
              <span>Painel Geral do Super-Administrador</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              Governança da Plataforma RifaCloud
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Gerencie organizações, administradores e acompanhe a auditoria de todas as ações executadas no sistema.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/admin/tenants"
              className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-xl shadow-md shadow-amber-500/20 transition-all flex items-center gap-1.5"
            >
              <Building2 className="w-4 h-4" />
              <span>Gerenciar Organizações</span>
            </Link>
            <Link
              href="/admin/auditoria"
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-1.5"
            >
              <ShieldAlert className="w-4 h-4 text-emerald-400" />
              <span>Auditoria do Sistema</span>
            </Link>
          </div>
        </div>

        {/* Banner Informativo de Separação de Acessos */}
        <div className="p-5 rounded-2xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/40 flex items-start gap-3.5">
          <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs text-slate-700 dark:text-slate-300">
            <span className="font-bold block text-slate-900 dark:text-white text-sm mb-0.5">
              Isolamento e Autonomia de Tenants
            </span>
            O Super-Administrador não possui acesso direto à gestão de rifas, bilhetes ou sorteios de tenants.
            Cada organização possui seu administrador exclusivo cadastrado com CPF e e-mail próprio para gerenciar suas operações.
          </div>
        </div>

        {/* Métricas Consolidadas para o Superadmin */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Organizações (Tenants)
              </span>
              <div className="w-9 h-9 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500">
                <Building2 className="w-5 h-5" />
              </div>
            </div>
            <div className="text-3xl font-black text-slate-900 dark:text-white">
              {superadminData?.totalTenants || 0}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Ambientes ativos com administradores exclusivos
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-500 uppercase tracking-wider">
                Total de Bilhetes Vendidos
              </span>
              <div className="w-9 h-9 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                <Ticket className="w-5 h-5" />
              </div>
            </div>
            <div className="text-3xl font-black text-emerald-600 dark:text-emerald-400">
              {superadminData?.soldTickets || 0}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              De {superadminData?.totalTickets || 0} bilhetes cadastrados
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-teal-500 uppercase tracking-wider">
                Taxa de Vendas Consolidada
              </span>
              <div className="w-9 h-9 rounded-xl bg-teal-500/10 flex items-center justify-center text-teal-500">
                <TrendingUp className="w-5 h-5" />
              </div>
            </div>
            <div className="text-3xl font-black text-teal-600 dark:text-teal-400">
              {superadminData?.salesPercent || 0}%
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Média consolidada em toda a plataforma
            </div>
          </div>
        </div>

        {/* Links Rápidos */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Link
            href="/admin/tenants"
            className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:border-amber-500 transition-all group flex items-center justify-between"
          >
            <div>
              <div className="font-bold text-slate-900 dark:text-white text-base group-hover:text-amber-500 transition-colors flex items-center gap-2">
                <Building2 className="w-5 h-5 text-amber-500" />
                Cadastrar e Gerenciar Organizações
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Cadastre novas organizações e vincule seus administradores obrigatórios com CPF e e-mail.
              </p>
            </div>
            <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-amber-500 transition-colors shrink-0 ml-3" />
          </Link>

          <Link
            href="/admin/auditoria"
            className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:border-emerald-500 transition-all group flex items-center justify-between"
          >
            <div>
              <div className="font-bold text-slate-900 dark:text-white text-base group-hover:text-emerald-500 transition-colors flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-emerald-500" />
                Auditoria de Acessos e Ações
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Histórico completo com data, hora, IP, usuário e ações executadas em todo o sistema.
              </p>
            </div>
            <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-emerald-500 transition-colors shrink-0 ml-3" />
          </Link>
        </div>
      </div>
    );
  }

  // Dashboard do Administrador do Tenant (ADMIN)
  const totalPot = 200 * 20; // R$ 4.000,00
  const collectedPaid = (data?.counts.pago || 0) * 20;
  const pendingCollection = (data?.counts.reservado || 0) * 20;

  return (
    <div className="space-y-8">
      {/* Top Greeting */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            Visão Geral da Rifa
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Acompanhe o status em tempo real dos nomes e bilhetes da sua organização.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/admin/bilhetes"
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-600/20 transition-all flex items-center gap-1.5"
          >
            <Ticket className="w-4 h-4" />
            <span>Gerenciar Bilhetes</span>
          </Link>
          <Link
            href="/admin/sorteio"
            className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-xl shadow-md shadow-amber-500/20 transition-all flex items-center gap-1.5"
          >
            <Trophy className="w-4 h-4" />
            <span>Sala do Sorteio</span>
          </Link>
        </div>
      </div>

      {/* Cards de Métricas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Total de Nomes
            </span>
            <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300">
              <Ticket className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 dark:text-white">
            {data?.counts.total || 200} Bilhetes
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {data?.counts.disponivel || 0} ainda disponíveis para compra
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-500 uppercase tracking-wider">
              Aguardando Aprovação
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-amber-500">
            {data?.counts.reservado || 0}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {formatCurrency(pendingCollection)} em comprovantes a validar
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-500 uppercase tracking-wider">
              Nomes Pagos & Confirmados
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-emerald-600 dark:text-emerald-400">
            {data?.counts.pago || 0}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Total Arrecadado: {formatCurrency(collectedPaid)}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-teal-500 uppercase tracking-wider">
              Meta Total da Rifa
            </span>
            <div className="w-9 h-9 rounded-xl bg-teal-500/10 flex items-center justify-center text-teal-500">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 dark:text-white">
            {formatCurrency(totalPot)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Meta estimada da arrecadação
          </div>
        </div>
      </div>

      {/* Comprovantes Aguardando Aprovação */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Clock className="w-5 h-5 text-amber-500" />
              Comprovantes Aguardando Aprovação
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Revise e aprove os comprovantes de pagamento para confirmar as cidades escolhidas.
            </p>
          </div>

          <Link
            href="/admin/bilhetes?status=RESERVADO"
            className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
          >
            <span>Ver todos ({data?.counts.reservado || 0})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="py-12 text-center text-slate-400">
            <div className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
            Carregando dados...
          </div>
        ) : (data?.recentPending || []).length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
            <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">
              Nenhum comprovante pendente no momento!
            </h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Todas as reservas recebidas já foram avaliadas ou aguardam novos compradores na página da rifa.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-3.5">#</th>
                  <th className="px-6 py-3.5">Cidade (Nome da Rifa)</th>
                  <th className="px-6 py-3.5">Comprador</th>
                  <th className="px-6 py-3.5">Telefone</th>
                  <th className="px-6 py-3.5">Data Reserva</th>
                  <th className="px-6 py-3.5 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {(data?.recentPending || []).slice(0, 5).map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-6 py-4 font-mono font-bold text-slate-400">#{b.number}</td>
                    <td className="px-6 py-4 font-bold text-slate-900 dark:text-white">
                      {b.displayName}
                    </td>
                    <td className="px-6 py-4 text-slate-700 dark:text-slate-300">{b.buyerName}</td>
                    <td className="px-6 py-4 text-slate-500 dark:text-slate-400">{b.buyerPhone}</td>
                    <td className="px-6 py-4 text-xs text-slate-500 dark:text-slate-400">
                      {formatDateTime(b.reservedAt)}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link
                        href={`/admin/bilhetes?status=RESERVADO`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Revisar</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
