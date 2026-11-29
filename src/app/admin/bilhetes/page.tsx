'use client';

import React, { useState, useEffect } from 'react';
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

export default function BilhetesAdminPage() {
  const [bilhetes, setBilhetes] = useState<Bilhete[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [search, setSearch] = useState('');

  // Modal de Comprovante
  const [viewingReceipt, setViewingReceipt] = useState<Bilhete | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isSuperadminRestricted, setIsSuperadminRestricted] = useState(false);

  useEffect(() => {
    fetchBilhetes();
  }, [page, statusFilter]);

  const fetchBilhetes = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.set('page', page.toString());
      if (statusFilter) params.set('status', statusFilter);
      if (search) params.set('search', search);

      const res = await fetch(`/api/admin/bilhetes?${params.toString()}`);
      const json = await res.json();
      if (res.ok) {
        setBilhetes(json.items || []);
        setTotalPages(json.pagination?.totalPages || 1);
        setTotalItems(json.pagination?.totalItems || 0);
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

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchBilhetes();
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
        text: action === 'APROVAR' ? 'Pagamento APROVADO com sucesso!' : 'Comprovante REJEITADO e cidade liberada.',
      });
      setViewingReceipt(null);
      await fetchBilhetes();
    } catch (err: any) {
      setFeedbackMessage({ type: 'error', text: err.message || 'Erro na operação' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteBilhete = async (bilheteId: string, displayName: string) => {
    if (!confirm(`Deseja realmente aplicar a exclusão lógica na cidade "${displayName}"?`)) return;

    try {
      const res = await fetch(`/api/admin/bilhetes/${bilheteId}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Não foi possível excluir o bilhete.');
        return;
      }
      setFeedbackMessage({ type: 'success', text: data.message });
      await fetchBilhetes();
    } catch (e) {
      alert('Erro ao excluir bilhete.');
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
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <Ticket className="w-7 h-7 text-emerald-500" />
            Gestão de Bilhetes & Comprovantes
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Listagem paginada (limite estrito de 30 por página) com verificação de comprovantes e exclusão lógica com verificação de dependência.
          </p>
        </div>

        <div className="text-xs font-bold px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 self-start sm:self-auto">
          Exibindo {bilhetes.length} de {totalItems} registros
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
            placeholder="Buscar por nome da cidade, UF, comprador ou telefone..."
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
            Todos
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
            Disponíveis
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
            Aguardando Aprovação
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
            Pagos
          </button>
        </div>
      </div>

      {/* Tabela de Listagem */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3.5">#</th>
                <th className="px-5 py-3.5">Cidade - UF</th>
                <th className="px-5 py-3.5">Status</th>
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
                    Carregando página {page}...
                  </td>
                </tr>
              ) : bilhetes.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                    Nenhum registro encontrado.
                  </td>
                </tr>
              ) : (
                bilhetes.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-5 py-3.5 font-mono font-bold text-slate-400">#{b.number}</td>
                    <td className="px-5 py-3.5 font-bold text-slate-900 dark:text-white">
                      {b.displayName}
                    </td>
                    <td className="px-5 py-3.5">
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
                        <span className="text-[11px] px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold">
                          Pago (R$ 20,00)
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
                          <span>Ver Imagem</span>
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
                          onClick={() => handleDeleteBilhete(b.id, b.displayName)}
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
            Página <strong>{page}</strong> de <strong>{totalPages}</strong> (30 itens por página)
          </div>

          <div className="flex items-center space-x-2">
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

      {/* Modal de Visualização e Avaliação do Comprovante de Pagamento */}
      {viewingReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 max-w-lg w-full p-6 sm:p-8 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white">
                  Comprovante de Pagamento
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Cidade: {viewingReceipt.displayName} (#{viewingReceipt.number})
                </p>
              </div>
              <button
                onClick={() => setViewingReceipt(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Detalhes do Comprador e Lote de Cidades */}
            <div className="space-y-2 text-xs">
              <p>
                <strong>Comprador:</strong> {viewingReceipt.buyerName}
              </p>
              <p>
                <strong>Telefone / WhatsApp:</strong> {viewingReceipt.buyerPhone}
              </p>
              <p>
                <strong>Data do Envio:</strong> {formatDateTime(viewingReceipt.reservedAt)}
              </p>

              {/* Informação do Pedido Múltiplo / Grupo de Cidades com 1 Comprovante */}
              {viewingReceipt.purchaseGroupId && (
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-1 mt-2">
                  <div className="font-bold text-emerald-700 dark:text-emerald-400 flex items-center justify-between">
                    <span>Pedido de Múltiplos Nomes com 1 Único Comprovante</span>
                    <span>Total Pago: {formatCurrency(viewingReceipt.totalPaid || 20)}</span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    A aprovação ou rejeição abaixo será aplicada automaticamente a <strong>todas as cidades</strong> vinculadas a este mesmo comprovante.
                  </p>
                </div>
              )}
            </div>

            {/* Visualização do Comprovante (Imagem ou PDF) */}
            <div className="border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden bg-slate-950 max-h-80 flex flex-col items-center justify-center p-4 relative group">
              {viewingReceipt.receiptUrl ? (
                viewingReceipt.receiptUrl.startsWith('data:application/pdf') || viewingReceipt.receiptFileName?.toLowerCase().endsWith('.pdf') ? (
                  <div className="p-6 flex flex-col items-center justify-center text-center space-y-3">
                    <div className="w-16 h-16 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center shadow-inner">
                      <FileText className="w-10 h-10" />
                    </div>
                    <div className="text-white text-xs font-bold truncate max-w-xs">
                      {viewingReceipt.receiptFileName || 'comprovante.pdf'}
                    </div>
                    <a
                      href={`/api/images/bilhete/${viewingReceipt.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-2 transition-all shadow-md"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>Abrir Documento PDF no Navegador</span>
                    </a>
                  </div>
                ) : (
                  <>
                    <img
                      src={`/api/images/bilhete/${viewingReceipt.id}`}
                      alt="Comprovante de pagamento anexado no banco de dados"
                      className="max-h-72 w-auto object-contain rounded-xl"
                      onError={(e) => {
                        if (viewingReceipt.receiptUrl) {
                          (e.target as HTMLImageElement).src = viewingReceipt.receiptUrl;
                        }
                      }}
                    />
                    <a
                      href={`/api/images/bilhete/${viewingReceipt.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="absolute bottom-3 right-3 px-3 py-1.5 rounded-lg bg-black/70 hover:bg-black/90 text-white text-[11px] font-bold flex items-center gap-1 backdrop-blur-md transition-all shadow-md"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Ver Original do Banco</span>
                    </a>
                  </>
                )
              ) : (
                <p className="text-slate-400 py-10">Arquivo não disponível</p>
              )}
            </div>

            {/* Botões de Decisão */}
            {viewingReceipt.status === 'RESERVADO' && (
              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleAction(viewingReceipt.id, 'REJEITAR')}
                  className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-sm"
                >
                  <X className="w-4 h-4" />
                  <span>{viewingReceipt.purchaseGroupId ? 'Rejeitar Pedido Completo' : 'Rejeitar Comprovante'}</span>
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleAction(viewingReceipt.id, 'APROVAR')}
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-emerald-600/20"
                >
                  <Check className="w-4 h-4" />
                  <span>{viewingReceipt.purchaseGroupId ? 'Aprovar Todas as Cidades do Comprovante' : 'Aprovar Pagamento'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
