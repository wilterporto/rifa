'use client';

import React, { useState, useEffect } from 'react';
import {
  Building2,
  Plus,
  Trash2,
  Users,
  ChevronLeft,
  ChevronRight,
  X,
  AlertCircle,
  CheckCircle2,
  UserCheck,
  Mail,
  ShieldCheck,
  Edit2,
  PowerOff,
  PlayCircle,
  PauseCircle,
  AlertTriangle,
  Lock,
} from 'lucide-react';
import { formatDateTime } from '@/lib/utils';
import { formatCpf, cleanCpf } from '@/lib/cpf';
import { TenantStatus, TENANT_STATUS_LABELS } from '@/lib/types/enums';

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
  status: 'ATIVO' | 'SUSPENSO' | 'INATIVO';
  createdAt: string;
  updatedAt: string;
  admin?: TenantAdminUser | null;
  usersCount?: number;
}

interface SummaryStats {
  totalTenants: number;
  activeTenants: number;
  suspendedTenants: number;
  inactiveTenants: number;
}

interface ConfirmDialogState {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  variant: 'danger' | 'warning' | 'success';
  onConfirm: () => Promise<void>;
}

export default function TenantsAdminPage() {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [summary, setSummary] = useState<SummaryStats>({
    totalTenants: 0,
    activeTenants: 0,
    suspendedTenants: 0,
    inactiveTenants: 0,
  });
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

  // Modal de Edição de Tenant e Administrador
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingTenantId, setEditingTenantId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editSlug, setEditSlug] = useState('');
  const [editStatus, setEditStatus] = useState<TenantStatus>(TenantStatus.ATIVO);
  const [editAdminName, setEditAdminName] = useState('');
  const [editAdminCpf, setEditAdminCpf] = useState('');
  const [editAdminEmail, setEditAdminEmail] = useState('');
  const [editAdminPassword, setEditAdminPassword] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Modal de Confirmação Customizado (substitui confirm() do navegador)
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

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
        if (res.status === 403) {
          setError('Acesso restrito exclusivamente ao Superadmin.');
        }
        return;
      }
      const json = await res.json();
      setTenants(json.tenants || []);
      if (json.summary) {
        setSummary(json.summary);
      }
      setTotalPages(json.pagination?.totalPages || 1);
      setTotalItems(json.pagination?.totalItems || 0);
    } catch (e) {
      console.error(e);
      setError('Erro ao carregar lista de organizações.');
    } finally {
      setLoading(false);
    }
  };

  const handleCpfChange = (e: React.ChangeEvent<HTMLInputElement>, isEdit = false) => {
    const raw = e.target.value;
    const clean = cleanCpf(raw);
    if (clean.length <= 11) {
      const formatted = formatCpf(clean);
      if (isEdit) {
        setEditAdminCpf(formatted);
      } else {
        setAdminCpf(formatted);
      }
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

  const openEditModal = (t: Tenant) => {
    setError(null);
    setEditingTenantId(t.id);
    setEditName(t.name);
    setEditSlug(t.slug);
    setEditStatus((t.status as TenantStatus) || TenantStatus.ATIVO);
    setEditAdminName(t.admin?.name || '');
    setEditAdminCpf(t.admin?.cpf ? formatCpf(t.admin.cpf) : '');
    setEditAdminEmail(t.admin?.email || '');
    setEditAdminPassword('');
    setIsEditModalOpen(true);
  };

  const handleUpdateTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTenantId) return;

    try {
      setSavingEdit(true);
      setError(null);

      const res = await fetch(`/api/superadmin/tenants/${editingTenantId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editName,
          slug: editSlug,
          status: editStatus,
          adminName: editAdminName,
          adminCpf: editAdminCpf,
          adminEmail: editAdminEmail,
          adminPassword: editAdminPassword || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao atualizar organização e administrador');

      setFeedbackMessage({
        type: 'success',
        text: `Organização "${editName}" atualizada com sucesso!`,
      });
      setIsEditModalOpen(false);
      setEditingTenantId(null);

      await fetchTenants();
    } catch (err: any) {
      setError(err.message || 'Erro ao atualizar organização e administrador');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleQuickStatusChange = (t: Tenant, nextStatus: TenantStatus) => {
    const isSuspension = nextStatus === TenantStatus.SUSPENSO;
    const isDeactivation = nextStatus === TenantStatus.INATIVO;
    const isReactivation = nextStatus === TenantStatus.ATIVO;

    let title = 'Alterar Status da Organização';
    let message = `Deseja alterar o status da organização "${t.name}" para ${TENANT_STATUS_LABELS[nextStatus]}?`;
    let confirmLabel = 'Confirmar Alteração';
    let variant: 'danger' | 'warning' | 'success' = 'warning';

    if (isSuspension) {
      title = 'Suspender Organização';
      message = `Atenção: Ao suspender a organização "${t.name}", o acesso do administrador será imediatamente bloqueado e a visualização e reservas de suas rifas ficarão temporariamente suspensas.`;
      confirmLabel = 'Sim, Suspender Organização';
      variant = 'warning';
    } else if (isDeactivation) {
      title = 'Inativar Organização';
      message = `Atenção: Ao inativar a organização "${t.name}", todo o acesso administrativo e participação em suas rifas será bloqueado.`;
      confirmLabel = 'Sim, Inativar Organização';
      variant = 'danger';
    } else if (isReactivation) {
      title = 'Reativar Organização';
      message = `Deseja reativar a organização "${t.name}"? O acesso do administrador e a disponibilidade de suas rifas serão restabelecidos.`;
      confirmLabel = 'Sim, Reativar Organização';
      variant = 'success';
    }

    setConfirmDialog({
      isOpen: true,
      title,
      message,
      confirmLabel,
      variant,
      onConfirm: async () => {
        try {
          setActionLoading(true);
          const res = await fetch(`/api/superadmin/tenants/${t.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: nextStatus }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Erro ao alterar status da organização');

          setFeedbackMessage({ type: 'success', text: data.message });
          setConfirmDialog(null);
          await fetchTenants();
        } catch (err: any) {
          setFeedbackMessage({ type: 'error', text: err.message || 'Falha na operação' });
          setConfirmDialog(null);
        } finally {
          setActionLoading(false);
        }
      },
    });
  };

  const handleDeleteTenant = (t: Tenant) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Exclusão Lógica de Organização',
      message: `Deseja realizar a exclusão lógica da organização "${t.name}"? Conforme a regra do sistema, a exclusão só será permitida caso ela não possua dependência de dados (como usuários ou rifas ativas vinculadas). Caso possua dependências, utilize a opção de suspender ou inativar o cadastro.`,
      confirmLabel: 'Confirmar Exclusão',
      variant: 'danger',
      onConfirm: async () => {
        try {
          setActionLoading(true);
          const res = await fetch(`/api/superadmin/tenants/${t.id}`, {
            method: 'DELETE',
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Não é possível excluir a organização.');

          setFeedbackMessage({ type: 'success', text: data.message });
          setConfirmDialog(null);
          await fetchTenants();
        } catch (err: any) {
          setFeedbackMessage({ type: 'error', text: err.message || 'Falha ao excluir organização' });
          setConfirmDialog(null);
        } finally {
          setActionLoading(false);
        }
      },
    });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case TenantStatus.ATIVO:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            Ativo
          </span>
        );
      case TenantStatus.SUSPENSO:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
            <PauseCircle className="w-3.5 h-3.5 text-amber-500" />
            Suspenso
          </span>
        );
      case TenantStatus.INATIVO:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
            <PowerOff className="w-3.5 h-3.5 text-rose-500" />
            Inativo
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-500">
            {status}
          </span>
        );
    }
  };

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
            Gestão exclusiva de organizações da plataforma RifaCloud. Cadastre, edite, suspenda/inative instituições e controle seus administradores.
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

      {/* Cards de Governança Exclusivos de Organizações (Sem métricas de bilhetes ou rifas) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
              Total de Organizações
            </span>
            <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mt-1">
              {summary.totalTenants}
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 block">
              Instituições cadastradas no sistema
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
            <Building2 className="w-6 h-6" />
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
              Organizações Ativas
            </span>
            <div className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
              {summary.activeTenants}
            </div>
            <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium mt-0.5 block">
              Com acesso regular habilitado
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
              Suspensas ou Inativas
            </span>
            <div className="text-2xl sm:text-3xl font-black text-rose-500 mt-1">
              {summary.suspendedTenants + summary.inactiveTenants}
            </div>
            <span className="text-xs text-rose-500 dark:text-rose-400 font-medium mt-0.5 block">
              {summary.suspendedTenants} suspensa(s) • {summary.inactiveTenants} inativa(s)
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-rose-500/10 text-rose-500 flex items-center justify-center">
            <PowerOff className="w-6 h-6" />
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

      {/* Tabela de Organizações (Limitada a 30 por página conforme diretrizes) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3.5">Organização</th>
                <th className="px-5 py-3.5">Identificador (Slug)</th>
                <th className="px-5 py-3.5 text-center">Status</th>
                <th className="px-5 py-3.5">Administrador Vinculado</th>
                <th className="px-5 py-3.5 text-center">Usuários</th>
                <th className="px-5 py-3.5">Cadastrado em</th>
                <th className="px-5 py-3.5 text-right">Ações de Gestão</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                    <div className="w-8 h-8 border-3 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                    Carregando organizações...
                  </td>
                </tr>
              ) : tenants.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                    Nenhuma organização cadastrada.
                  </td>
                </tr>
              ) : (
                tenants.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-5 py-3.5 font-bold text-slate-900 dark:text-white">
                      <div className="flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-amber-500 shrink-0" />
                        <span>{t.name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                      {t.slug}
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      {getStatusBadge(t.status)}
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
                      <span className="inline-flex items-center gap-1 font-semibold px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        {t.usersCount ?? 1}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500 dark:text-slate-400">
                      {formatDateTime(t.createdAt)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {/* Botão de Edição */}
                        <button
                          onClick={() => openEditModal(t)}
                          className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                          title="Editar organização e administrador"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>

                        {/* Botão de Suspensão / Reativação */}
                        {t.status === TenantStatus.ATIVO ? (
                          <button
                            onClick={() => handleQuickStatusChange(t, TenantStatus.SUSPENSO)}
                            className="p-1.5 text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/40 rounded-lg transition-colors"
                            title="Suspender organização (bloqueia administrador e rifas)"
                          >
                            <PauseCircle className="w-4 h-4" />
                          </button>
                        ) : (
                          <button
                            onClick={() => handleQuickStatusChange(t, TenantStatus.ATIVO)}
                            className="p-1.5 text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-lg transition-colors"
                            title="Reativar organização"
                          >
                            <PlayCircle className="w-4 h-4" />
                          </button>
                        )}

                        {/* Botão de Exclusão Lógica */}
                        <button
                          onClick={() => handleDeleteTenant(t)}
                          className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors"
                          title="Excluir organização (aplica exclusão lógica se sem dependências)"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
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
                  Cadastre a instituição e vincule o administrador obrigatório.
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
                      onChange={(e) => handleCpfChange(e, false)}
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

      {/* Modal de Edição de Organização & Administrador */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-150 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 max-w-lg w-full p-6 sm:p-8 shadow-2xl space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Edit2 className="w-5 h-5 text-amber-500" />
                  Editar Organização & Administrador
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Atualize os dados da instituição, altere seu status de suspensão e dados do administrador.
                </p>
              </div>
              <button
                onClick={() => setIsEditModalOpen(false)}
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

            <form onSubmit={handleUpdateTenant} className="space-y-4 text-xs">
              {/* Seção 1: Dados da Organização */}
              <div className="space-y-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800">
                <div className="font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-amber-500" />
                  Dados da Organização
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    Nome da Organização <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                      Identificador (Slug) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={editSlug}
                      onChange={(e) => setEditSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                      Status da Organização <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as TenantStatus)}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-medium"
                    >
                      <option value={TenantStatus.ATIVO}>Ativo (Acesso Liberado)</option>
                      <option value={TenantStatus.SUSPENSO}>Suspenso (Acesso Bloqueado)</option>
                      <option value={TenantStatus.INATIVO}>Inativo (Acesso Desativado)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Seção 2: Administrador Vinculado */}
              <div className="space-y-3 p-3.5 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-800/40">
                <div className="font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  Administrador Vinculado
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    Nome Completo do Administrador <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editAdminName}
                    onChange={(e) => setEditAdminName(e.target.value)}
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
                      value={editAdminCpf}
                      onChange={(e) => handleCpfChange(e, true)}
                      maxLength={14}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                      Nova Senha (Opcional)
                    </label>
                    <input
                      type="password"
                      placeholder="Deixe em branco para manter"
                      value={editAdminPassword}
                      onChange={(e) => setEditAdminPassword(e.target.value)}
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
                    value={editAdminEmail}
                    onChange={(e) => setEditAdminEmail(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black shadow-md shadow-amber-500/20 disabled:opacity-50"
                >
                  {savingEdit ? 'Salvando...' : 'Salvar Alterações'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Confirmação Customizado do Sistema (Exclusão, Suspensão, Reativação) */}
      {confirmDialog && confirmDialog.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-6 sm:p-7 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div
                className={`p-2.5 rounded-2xl shrink-0 ${
                  confirmDialog.variant === 'danger'
                    ? 'bg-rose-500/10 text-rose-500'
                    : confirmDialog.variant === 'warning'
                    ? 'bg-amber-500/10 text-amber-500'
                    : 'bg-emerald-500/10 text-emerald-500'
                }`}
              >
                {confirmDialog.variant === 'danger' ? (
                  <AlertCircle className="w-6 h-6" />
                ) : confirmDialog.variant === 'warning' ? (
                  <AlertTriangle className="w-6 h-6" />
                ) : (
                  <CheckCircle2 className="w-6 h-6" />
                )}
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  {confirmDialog.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                  {confirmDialog.message}
                </p>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                disabled={actionLoading}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold text-xs hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmDialog.onConfirm}
                disabled={actionLoading}
                className={`px-4 py-2 rounded-xl text-white font-black text-xs shadow-md transition-all disabled:opacity-50 ${
                  confirmDialog.variant === 'danger'
                    ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/20'
                    : confirmDialog.variant === 'warning'
                    ? 'bg-amber-500 hover:bg-amber-600 text-slate-950 shadow-amber-500/20'
                    : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'
                }`}
              >
                {actionLoading ? 'Processando...' : confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
