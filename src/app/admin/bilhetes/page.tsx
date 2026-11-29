'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  Ticket,
  Search,
  Check,
  X,
  Eye,
  Trash2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Filter,
  CheckCircle2,
  ExternalLink,
  FileText,
  Building2,
  Trophy,
  Sparkles,
  ArrowRight,
  Clock,
  DollarSign,
  Percent,
} from 'lucide-react';
import Link from 'next/link';
import { formatCurrency, formatDateTime } from '@/lib/utils';

interface Bilhete {
  id: string;
  number: number;
  cityName: string;
  stateUf: string;
  displayName: string;
  status: 'DISPONIVEL' | 'RESERVADO' | 'PAGO' | 'CANCELADO';
  buyerName: string | null;
  buyerPhone: string | null;
  buyerEmail: string | null;
  purchaseGroupId: string | null;
  totalPaid: number | null;
  receiptUrl: string | null;
  receiptFileName?: string | null;
  reservedAt: string | null;
  paidAt: string | null;
}

interface RifaOption {
  id: string;
  title: string;
  slug: string | null;
  status: string;
  totalNumbers: number;
  ticketType: string;
  namingTheme: string | null;
  price: number;
  minSalesPercent: number;
  createdAt: string;
}

function BilhetesContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const urlRifaId = searchParams.get('rifaId') || '';

  const [rifas, setRifas] = useState<RifaOption[]>([]);
  const [selectedRifa, setSelectedRifa] = useState<RifaOption | null>(null);
  const [currentRifaId, setCurrentRifaId] = useState<string>(urlRifaId);

  const [bilhetes, setBilhetes] = useState<Bilhete[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [search, setSearch] = useState('');

  const [counts, setCounts] = useState({
    total: 0,
    disponivel: 0,
    reservado: 0,
    pago: 0,
    cancelado: 0,
  });

  // Modal de Comprovante
  const [viewingReceipt, setViewingReceipt] = useState<Bilhete | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isSuperadminRestricted, setIsSuperadminRestricted] = useState(false);

  // Modal de Confirmação de Exclusão
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: string; name: string } | null>(null);

  // Sincroniza se o parâmetro da URL mudar
  useEffect(() => {
    if (urlRifaId && urlRifaId !== currentRifaId) {
      setCurrentRifaId(urlRifaId);
      setPage(1);
    }
  }, [urlRifaId]);

  useEffect(() => {
    fetchBilhetes(currentRifaId);
  }, [page, statusFilter, currentRifaId]);

  const fetchBilhetes = async (targetRifaId?: string) => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.set('page', page.toString());
      if (statusFilter) params.set('status', statusFilter);
      if (search) params.set('search', search);

      const rifaToQuery = targetRifaId || currentRifaId;
      if (rifaToQuery) {
        params.set('rifaId', rifaToQuery);
      }

      const res = await fetch(`/api/admin/bilhetes?${params.toString()}`);
      const json = await res.json();
      if (res.ok) {
        setBilhetes(json.items || []);
        setTotalPages(json.pagination?.totalPages || 1);
        setTotalItems(json.pagination?.totalItems || 0);
        if (json.counts) setCounts(json.counts);
        if (json.rifas) setRifas(json.rifas);
        if (json.selectedRifa) {
          setSelectedRifa(json.selectedRifa);
          if (!currentRifaId) {
            setCurrentRifaId(json.selectedRifa.id);
          }
        }
      } else {
        if (res.status === 403 && json.error?.includes('Super-Administrador')) {
          setIsSuperadminRestricted(true);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleRifaChange = (newRifaId: string) => {
    setCurrentRifaId(newRifaId);
    setPage(1);
    router.push(`/admin/bilhetes?rifaId=${newRifaId}`, { scroll: false });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchBilhetes(currentRifaId);
  };

  const handleAction = async (bilheteId: string, action: 'APROVAR' | 'REJEITAR') => {
    try {
      setActionLoading(true);
      const res = await fetch(`/api/admin/bilhetes/${bilheteId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao processar ação');

      setFeedbackMessage({
        type: 'success',
        text: action === 'APROVAR' ? 'Pagamento APROVADO com sucesso!' : 'Comprovante REJEITADO e bilhete liberado.',
      });
      setViewingReceipt(null);
      await fetchBilhetes(currentRifaId);
    } catch (err: any) {
      setFeedbackMessage({ type: 'error', text: err.message || 'Erro na operação' });
    } finally {
      setActionLoading(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteConfirm) return;
    try {
      const res = await fetch(`/api/admin/bilhetes/${deleteConfirm.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedbackMessage({ type: 'error', text: data.error || 'Não foi possível excluir o bilhete.' });
        setDeleteConfirm(null);
        return;
      }
      setFeedbackMessage({ type: 'success', text: data.message });
      setDeleteConfirm(null);
      await fetchBilhetes(currentRifaId);
    } catch (e) {
      setFeedbackMessage({ type: 'error', text: 'Erro ao excluir bilhete.' });
      setDeleteConfirm(null);
    }
  };

  if (isSuperadminRestricted) {
    return (
      <div className="p-8 rounded-3xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 text-center space-y-4 max-w-2xl mx-auto my-12">
        <div className="w-16 h-16 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
          <Building2 className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          Acesso Restrito ao Administrador do Tenant
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          O <strong>Super-Administrador</strong> não possui acesso operacional direto à aprovação e gestão de bilhetes e comprovantes de tenants.
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          A gestão de comprovantes e bilhetes é uma responsabilidade exclusiva do administrador vinculado a cada organização.
        </p>
        <div className="pt-2">
          <Link
            href="/admin/tenants"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-sm shadow-md transition-all"
          >
            <span>Ir para Gestão de Organizações (Tenants)</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Header com Seletor de Rifa e Ações */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <Ticket className="w-7 h-7 text-emerald-500" />
            Bilhetes & Comprovantes
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Auditoria de comprovantes de pagamento, aprovação em lote e controle de bilhetes por rifa.
          </p>
        </div>

        {/* Seletor de Rifa Ativa/Selecionada */}
        <div className="flex items-center gap-2 self-start md:self-auto">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 whitespace-nowrap">
            Selecionar Rifa:
          </span>
          <select
            value={currentRifaId}
            onChange={(e) => handleRifaChange(e.target.value)}
            className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            {rifas.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title} ({r.totalNumbers} números • {r.status})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Banner de Dados da Rifa Selecionada */}
      {selectedRifa ? (
        <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950 border border-slate-800 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                  selectedRifa.status === 'ATIVA'
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    : selectedRifa.status === 'FINALIZADA'
                    ? 'bg-slate-700 text-slate-300'
                    : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                }`}
              >
                Rifa {selectedRifa.status}
              </span>
              <span className="text-xs text-slate-400">
                {selectedRifa.ticketType === 'NOMES' ? 'Nomes Temáticos' : 'Números Sequenciais'}
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              {selectedRifa.title}
            </h2>

            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
              <span className="flex items-center gap-1 font-bold text-emerald-400">
                <DollarSign className="w-4 h-4" />
                {formatCurrency(selectedRifa.price)} por bilhete
              </span>
              <span>•</span>
              <span>{selectedRifa.totalNumbers} bilhetes cadastrados</span>
              {selectedRifa.minSalesPercent > 0 && (
                <>
                  <span>•</span>
                  <span className="text-amber-400 font-semibold">
                    Meta para Sorteio: {selectedRifa.minSalesPercent}%
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {selectedRifa.slug && (
              <a
                href={`/r/${selectedRifa.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 text-white text-xs font-bold flex items-center gap-1.5 border border-slate-700 transition-all"
                title="Abrir página pública da rifa"
              >
                <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
                <span>Página Pública</span>
              </a>
            )}

            <Link
              href={`/admin/sorteio?rifaId=${selectedRifa.id}`}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black flex items-center gap-1.5 shadow-md shadow-amber-500/20 transition-all"
              title="Ir para a Sala de Sorteio desta rifa"
            >
              <Trophy className="w-4 h-4" />
              <span>Sala de Sorteio</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="p-6 rounded-2xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs flex items-center justify-between">
          <span>Nenhuma rifa selecionada ou cadastrada nesta organização.</span>
          <Link
            href="/admin/rifas"
            className="font-bold underline text-amber-600 dark:text-amber-400"
          >
            Cadastrar Rifa
          </Link>
        </div>
      )}

      {/* 4 Cards de Métricas da Rifa Selecionada */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Total de Bilhetes
          </span>
          <div className="text-2xl font-black text-slate-900 dark:text-white">
            {counts.total}
          </div>
          <span className="text-[10px] text-slate-400 block">Capacidade total da rifa</span>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
          <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider block">
            Disponíveis
          </span>
          <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
            {counts.disponivel}
          </div>
          <span className="text-[10px] text-slate-400 block">Prontos para compra</span>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
          <span className="text-[11px] font-bold text-amber-500 uppercase tracking-wider block">
            Aguardando Aprovação
          </span>
          <div className="text-2xl font-black text-amber-500">
            {counts.reservado}
          </div>
          <span className="text-[10px] text-amber-500/80 block">Comprovante anexado</span>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
          <span className="text-[11px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider block">
            Pagos & Confirmados
          </span>
          <div className="text-2xl font-black text-blue-600 dark:text-blue-400">
            {counts.pago}
          </div>
          <span className="text-[10px] text-slate-400 block">Participando do sorteio</span>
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

      {/* Filtros e Busca */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 shadow-sm">
        <form onSubmit={handleSearchSubmit} className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar por número, nome, cidade, comprador ou telefone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </form>

        <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
          <button
            onClick={() => {
              setStatusFilter('');
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all whitespace-nowrap ${
              statusFilter === ''
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            Todos ({counts.total})
          </button>
          <button
            onClick={() => {
              setStatusFilter('DISPONIVEL');
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all whitespace-nowrap ${
              statusFilter === 'DISPONIVEL'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            Disponíveis ({counts.disponivel})
          </button>
          <button
            onClick={() => {
              setStatusFilter('RESERVADO');
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all whitespace-nowrap ${
              statusFilter === 'RESERVADO'
                ? 'bg-amber-500 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            Aguardando ({counts.reservado})
          </button>
          <button
            onClick={() => {
              setStatusFilter('PAGO');
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all whitespace-nowrap ${
              statusFilter === 'PAGO'
                ? 'bg-slate-700 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            Pagos ({counts.pago})
          </button>
        </div>
      </div>

      {/* Tabela de Listagem de Bilhetes (Limitada a 30 por página) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3.5">#</th>
                <th className="px-5 py-3.5">Identificação do Bilhete</th>
                <th className="px-5 py-3.5 text-center">Status</th>
                <th className="px-5 py-3.5">Comprador</th>
                <th className="px-5 py-3.5">Contato</th>
                <th className="px-5 py-3.5">Comprovante</th>
                <th className="px-5 py-3.5 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                    <div className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                    Carregando bilhetes da rifa...
                  </td>
                </tr>
              ) : bilhetes.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                    Nenhum bilhete encontrado para esta rifa com os filtros selecionados.
                  </td>
                </tr>
              ) : (
                bilhetes.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-5 py-3.5 font-mono font-bold text-slate-400">#{b.number}</td>
                    <td className="px-5 py-3.5 font-bold text-slate-900 dark:text-white">
                      {b.displayName}
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      {b.status === 'DISPONIVEL' && (
                        <span className="text-[11px] px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold">
                          Disponível
                        </span>
                      )}
                      {b.status === 'RESERVADO' && (
                        <span className="text-[11px] px-2.5 py-1 rounded-md bg-amber-500/20 text-amber-600 dark:text-amber-400 font-bold">
                          Aguardando
                        </span>
                      )}
                      {b.status === 'PAGO' && (
                        <span className="text-[11px] px-2.5 py-1 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400 font-bold">
                          Pago ({formatCurrency(selectedRifa?.price || 20)})
                        </span>
                      )}
                      {b.status === 'CANCELADO' && (
                        <span className="text-[11px] px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 font-bold">
                          Cancelado
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-slate-800 dark:text-slate-200">
                      {b.buyerName || <span className="text-slate-400 italic">-</span>}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500 dark:text-slate-400">
                      {b.buyerPhone || '-'}
                    </td>
                    <td className="px-5 py-3.5">
                      {b.receiptUrl ? (
                        <button
                          onClick={() => setViewingReceipt(b)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-bold flex items-center gap-1 transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Ver Comprovante</span>
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400 italic">Sem anexo</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {b.status === 'RESERVADO' && (
                          <>
                            <button
                              onClick={() => handleAction(b.id, 'APROVAR')}
                              title="Aprovar Pagamento"
                              className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleAction(b.id, 'REJEITAR')}
                              title="Rejeitar Comprovante"
                              className="p-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white transition-colors"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}

                        <button
                          onClick={() => setDeleteConfirm({ id: b.id, name: b.displayName })}
                          title="Exclusão Lógica (Sujeita a verificação de dependência)"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Paginação Limitada a 30 por página (Regra Obrigatória) */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <div>
            Página <strong>{page}</strong> de <strong>{totalPages}</strong> ({totalItems} registros nesta rifa)
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Modal de Comprovante de Pagamento (Imagem compactada ou PDF) */}
      {viewingReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 max-w-xl w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <FileText className="w-5 h-5 text-emerald-500" />
                  Comprovante de Pagamento PIX
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Bilhete: <strong className="text-slate-800 dark:text-slate-200">{viewingReceipt.displayName}</strong>
                </p>
              </div>
              <button
                onClick={() => setViewingReceipt(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Dados do Comprador */}
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Comprador</span>
                <span className="font-bold text-slate-900 dark:text-white">{viewingReceipt.buyerName || '-'}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">WhatsApp / Telefone</span>
                <span className="font-bold text-slate-900 dark:text-white">{viewingReceipt.buyerPhone || '-'}</span>
              </div>
              {viewingReceipt.buyerEmail && (
                <div className="col-span-2">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">E-mail para Recibo</span>
                  <span className="font-mono text-slate-800 dark:text-slate-200">{viewingReceipt.buyerEmail}</span>
                </div>
              )}
              {viewingReceipt.totalPaid && (
                <div className="col-span-2">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Valor Total do Pedido</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                    {formatCurrency(viewingReceipt.totalPaid)}
                  </span>
                </div>
              )}
            </div>

            {/* Visualizador de Imagem ou PDF */}
            <div className="max-h-96 overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 flex items-center justify-center p-2">
              {viewingReceipt.receiptUrl?.startsWith('data:application/pdf') ||
              viewingReceipt.receiptFileName?.toLowerCase().endsWith('.pdf') ? (
                <div className="w-full space-y-2 p-4 text-center">
                  <iframe
                    src={viewingReceipt.receiptUrl || `/api/images/bilhete/${viewingReceipt.id}`}
                    className="w-full h-80 rounded-xl border border-slate-300 dark:border-slate-700"
                    title="Comprovante em PDF"
                  />
                  <a
                    href={viewingReceipt.receiptUrl || `/api/images/bilhete/${viewingReceipt.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold shadow-sm"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Abrir PDF em Nova Aba</span>
                  </a>
                </div>
              ) : (
                <img
                  src={viewingReceipt.receiptUrl || `/api/images/bilhete/${viewingReceipt.id}`}
                  alt="Comprovante de pagamento"
                  className="max-h-96 w-auto object-contain rounded-xl"
                />
              )}
            </div>

            {/* Botões de Decisão */}
            {viewingReceipt.status === 'RESERVADO' ? (
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleAction(viewingReceipt.id, 'REJEITAR')}
                  className="px-4 py-2 rounded-xl border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-xs font-bold transition-all disabled:opacity-50"
                >
                  {actionLoading ? 'Processando...' : 'Rejeitar Comprovante'}
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleAction(viewingReceipt.id, 'APROVAR')}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-md shadow-emerald-600/20 transition-all disabled:opacity-50 flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>{actionLoading ? 'Processando...' : 'Aprovar Pagamento'}</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500">
                <span>Status atual: <strong className="text-emerald-500">{viewingReceipt.status}</strong></span>
                <Link
                  href={`/recibo/${viewingReceipt.id}`}
                  target="_blank"
                  className="text-emerald-600 dark:text-emerald-400 font-bold hover:underline flex items-center gap-1"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Ver Recibo Oficial com Hash SHA-256</span>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal de Confirmação de Exclusão Customizado */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-rose-500/10 text-rose-500">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  Exclusão Lógica de Bilhete
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Deseja excluir logicamente o bilhete "{deleteConfirm.name}"?
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Conforme as regras do sistema, bilhetes que possuam compradores vinculados ou status de pagamento não podem ser excluídos por dependência.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setDeleteConfirm(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold text-xs"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs shadow-md shadow-rose-600/20"
              >
                Confirmar Exclusão
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function BilhetesAdminPage() {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center text-slate-400 flex flex-col items-center justify-center space-y-3">
          <div className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm">Carregando painel de bilhetes...</p>
        </div>
      }
    >
      <BilhetesContent />
    </Suspense>
  );
}
