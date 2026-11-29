'use client';

import React, { useState, useEffect } from 'react';
import {
  Building2,
  Plus,
  Trash2,
  Users,
  Ticket,
  ChevronLeft,
  ChevronRight,
  X,
  AlertCircle,
  CheckCircle2,
  TrendingUp,
  Percent,
  Clock,
  Sparkles,
  UserCheck,
  Mail,
  ShieldCheck,
  Key,
} from 'lucide-react';
import { formatDateTime } from '@/lib/utils';
import { formatCpf, cleanCpf } from '@/lib/cpf';

interface TenantAdminUser {
  id: string;
  name: string;
  cpf?: string | null;
  email: string;
  role: string;
  lastLoginAt?: string | null;
}

interface Tenant {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
  admin?: TenantAdminUser | null;
  _count: {
    users: number;
    rifas: number;
  };
  stats?: {
    totalTickets: number;
    soldTickets: number;
    reservedTickets: number;
    availableTickets: number;
    salesPercent: number;
    remainingPercent: number;
    remainingTickets: number;
  };
}

export default function TenantsAdminPage() {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // Modal de Criação de Tenant e Administrador
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [adminName, setAdminName] = useState('');
  const [adminCpf, setAdminCpf] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    fetchTenants();
  }, [page]);

  const fetchTenants = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/superadmin/tenants?page=${page}`);
      if (!res.ok) {
        if (res.status === 403) alert('Acesso restrito exclusivamente ao Superadmin.');
        return;
      }
      const json = await res.json();
      setTenants(json.tenants || []);
      setTotalPages(json.pagination?.totalPages || 1);
      setTotalItems(json.pagination?.totalItems || 0);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleCpfChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    const clean = cleanCpf(raw);
    if (clean.length <= 11) {
      setAdminCpf(formatCpf(clean));
    }
  };

  const handleCreateTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setCreating(true);
      setError(null);

      const res = await fetch('/api/superadmin/tenants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          slug,
          adminName,
          adminCpf,
          adminEmail,
          adminPassword,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao criar organização e administrador');

      setFeedbackMessage({
        type: 'success',
        text: `Organização "${name}" e Administrador "${adminName}" cadastrados com sucesso!`,
      });
      setIsModalOpen(false);

      // Limpar formulário
      setName('');
      setSlug('');
      setAdminName('');
      setAdminCpf('');
      setAdminEmail('');
      setAdminPassword('');

      await fetchTenants();
    } catch (err: any) {
      setError(err.message || 'Erro ao criar organização e administrador');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteTenant = async (id: string, tenantName: string) => {
    if (!confirm(`Deseja realizar a exclusão lógica do tenant "${tenantName}"? Esta ação só será permitida se não houver dependências.`)) return;

    try {
      const res = await fetch(`/api/superadmin/tenants/${id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Não é possível excluir o tenant.');
        return;
      }

      setFeedbackMessage({ type: 'success', text: data.message });
      await fetchTenants();
    } catch (e) {
      alert('Erro ao excluir tenant');
    }
  };

  const totalBilhetesVendidos = tenants.reduce((acc, t) => acc + (t.stats?.soldTickets || 0), 0);
  const totalBilhetesGerais = tenants.reduce((acc, t) => acc + (t.stats?.totalTickets || 0), 0);
  const percentualVendasGeral = totalBilhetesGerais > 0
    ? Number(((totalBilhetesVendidos / totalBilhetesGerais) * 100).toFixed(1))
    : 0;
  const percentualFaltanteGeral = Number(Math.max(0, 100 - percentualVendasGeral).toFixed(1));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <Building2 className="w-7 h-7 text-amber-500" />
            Organizações & Multitenancy
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Tela exclusiva para o Superadmin. Gerencie as organizações, seus administradores exclusivos e acompanhe as métricas consolidadas.
          </p>
        </div>

        <button
          onClick={() => {
            setError(null);
            setIsModalOpen(true);
          }}
          className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs flex items-center gap-2 shadow-lg shadow-amber-500/20 transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Nova Organização & Administrador</span>
        </button>
      </div>

      {/* Cards de Métricas de Vendas e Faltante Multitenant */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
              Bilhetes Vendidos
            </span>
            <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mt-1">
              {totalBilhetesVendidos}{' '}
              <span className="text-sm font-semibold text-slate-400 dark:text-slate-500">
                / {totalBilhetesGerais} total
              </span>
            </div>
            <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium mt-0.5 block">
              {totalBilhetesGerais - totalBilhetesVendidos} bilhetes disponíveis
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <Ticket className="w-6 h-6" />
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
              Percentual de Vendas
            </span>
            <div className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
              {percentualVendasGeral}%
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 block">
              Taxa de conversão consolidada
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
              Percentual Faltante
            </span>
            <div className="text-2xl sm:text-3xl font-black text-amber-500 mt-1">
              {percentualFaltanteGeral}%
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 block">
              Restante para meta de 100%
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
            <Clock className="w-6 h-6" />
          </div>
        </div>
      </div>

      {feedbackMessage && (
        <div
          className={`p-4 rounded-xl text-xs font-semibold flex items-center justify-between ${
            feedbackMessage.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
              : 'bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800'
          }`}
        >
          <span>{feedbackMessage.text}</span>
          <button onClick={() => setFeedbackMessage(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Tabela de Tenants (Limitada a 30 por página conforme diretrizes) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3.5">Organização (Tenant)</th>
                <th className="px-5 py-3.5">Slug</th>
                <th className="px-5 py-3.5">Administrador Vinculado</th>
                <th className="px-5 py-3.5 text-center">Rifas</th>
                <th className="px-5 py-3.5">Bilhetes Vendidos</th>
                <th className="px-5 py-3.5 text-center">% Vendas</th>
                <th className="px-5 py-3.5 text-center">% Faltante</th>
                <th className="px-5 py-3.5">Criado em</th>
                <th className="px-5 py-3.5 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-6 py-12 text-center text-slate-400">
                    <div className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                    Carregando organizações...
                  </td>
                </tr>
              ) : tenants.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-6 py-12 text-center text-slate-400">
                    Nenhuma organização cadastrada.
                  </td>
                </tr>
              ) : (
                tenants.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-5 py-3.5 font-bold text-slate-900 dark:text-white">
                      {t.name}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                      {t.slug}
                    </td>
                    <td className="px-5 py-3.5 text-xs">
                      {t.admin ? (
                        <div>
                          <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                            <span>{t.admin.name}</span>
                          </div>
                          <div className="text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                            <Mail className="w-3 h-3 text-slate-400" />
                            <span>{t.admin.email}</span>
                          </div>
                          {t.admin.cpf && (
                            <div className="font-mono text-[11px] text-slate-400 mt-0.5">
                              CPF: {formatCpf(t.admin.cpf)}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-amber-500 font-medium">Sem administrador direto</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-center text-slate-700 dark:text-slate-300">
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <Ticket className="w-3.5 h-3.5 text-slate-400" />
                        {t._count.rifas}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {t.stats?.soldTickets || 0}{' '}
                        <span className="text-slate-400 font-normal">
                          / {t.stats?.totalTickets || 0}
                        </span>
                      </div>
                      {Boolean(t.stats?.reservedTickets) && (
                        <span className="text-[10px] text-amber-500 font-medium">
                          +{t.stats?.reservedTickets} aguardando
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                        {t.stats?.salesPercent || 0}%
                      </span>
                      <div className="w-16 bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden mx-auto mt-1">
                        <div
                          className="bg-emerald-500 h-full"
                          style={{ width: `${Math.min(100, t.stats?.salesPercent || 0)}%` }}
                        ></div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                        {t.stats?.remainingPercent ?? 100}%
                      </span>
                      <div className="w-16 bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden mx-auto mt-1">
                        <div
                          className="bg-amber-400 h-full"
                          style={{ width: `${Math.min(100, t.stats?.remainingPercent ?? 100)}%` }}
                        ></div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500 dark:text-slate-400">
                      {formatDateTime(t.createdAt)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        onClick={() => handleDeleteTenant(t.id, t.name)}
                        className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors"
                        title="Excluir tenant (aplica exclusão lógica se sem dependências)"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Paginação Limitada a 30 por página */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <div>
            Página <span className="font-bold">{page}</span> de <span className="font-bold">{totalPages}</span> ({totalItems} organizações)
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Modal de Criação de Tenant e Administrador Vinculado com Asterisco Vermelho nos Campos Obrigatórios */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-150 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 max-w-lg w-full p-6 sm:p-8 shadow-2xl space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-amber-500" />
                  Nova Organização & Administrador
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Cadastre o tenant e seu respectivo administrador exclusivo.
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-xl text-xs text-red-600 dark:text-red-400 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleCreateTenant} className="space-y-4 text-xs">
              {/* Seção 1: Dados da Organização */}
              <div className="space-y-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800">
                <div className="font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-amber-500" />
                  Dados da Organização (Tenant)
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    Nome da Organização <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Rifa Beneficente do Nordeste"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (!slug) {
                        setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '-'));
                      }
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    Identificador Único (Slug) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="rifa-nordeste"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))}
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono"
                  />
                </div>
              </div>

              {/* Seção 2: Administrador Exclusivo do Tenant */}
              <div className="space-y-3 p-3.5 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-800/40">
                <div className="font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  Administrador Exclusivo do Tenant
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 -mt-1">
                  Este usuário gerenciará as rifas desta organização com exclusividade, não podendo configurar outros tenants.
                </p>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    Nome Completo do Administrador <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Carlos Eduardo de Oliveira"
                    value={adminName}
                    onChange={(e) => setAdminName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                      CPF do Administrador <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="000.000.000-00"
                      value={adminCpf}
                      onChange={handleCpfChange}
                      maxLength={14}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                      Senha Inicial <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      placeholder="Mínimo 6 caracteres"
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    E-mail para Recuperação de Acesso & Login <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="admin.organizacao@empresa.com.br"
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">
                    Utilizado para login e para notificações de recuperação de conta.
                  </span>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black shadow-md shadow-amber-500/20 disabled:opacity-50"
                >
                  {creating ? 'Cadastrando...' : 'Cadastrar Organização & Admin'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
