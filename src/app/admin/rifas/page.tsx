'use client';

import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Plus,
  Trophy,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Eye,
  Loader2,
  RefreshCw,
  Hash,
  FileText,
  DollarSign,
  ChevronLeft,
  ChevronRight,
  Radio,
  Sliders,
  Copy,
  Check,
  ExternalLink,
  Building2,
} from 'lucide-react';
import Link from 'next/link';
import {
  TicketQuantityOption,
  TicketType,
  NamingTheme,
  NAMING_THEME_LABELS,
  TICKET_QUANTITY_OPTIONS,
  PixKeyType,
  RifaStatus,
} from '@/lib/types/enums';

interface PrizeInput {
  position: number;
  title: string;
  description: string;
  value?: number;
}

export default function GerenciarRifasPage() {
  const [rifas, setRifas] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [isSuperadminRestricted, setIsSuperadminRestricted] = useState(false);

  const handleCopyLink = (slug: string) => {
    if (typeof window === 'undefined') return;
    const shareUrl = `${window.location.origin}/r/${slug}`;
    navigator.clipboard.writeText(shareUrl);
    setCopiedSlug(slug);
    setTimeout(() => setCopiedSlug(null), 2500);
  };

  // Modal de Criação de Rifa
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Campos do Formulário
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('20.00');
  const [totalNumbers, setTotalNumbers] = useState<number>(TicketQuantityOption.QTY_200);
  const [minSalesPercent, setMinSalesPercent] = useState<number>(80);
  const [ticketType, setTicketType] = useState<TicketType>(TicketType.NOMES);
  const [namingTheme, setNamingTheme] = useState<NamingTheme>(NamingTheme.CIDADES_DIFERENTES_BRASIL);
  const [totalPrizes, setTotalPrizes] = useState<number>(4);
  const [prizes, setPrizes] = useState<PrizeInput[]>([
    { position: 1, title: 'Moto Honda CG 160 0km', description: 'Ou R$ 16.000,00 no PIX' },
    { position: 2, title: 'iPhone 16 Pro 256GB', description: 'Ou R$ 8.000,00 no PIX' },
    { position: 3, title: 'Smart TV 65" 4K UHD', description: 'Ou R$ 4.000,00 no PIX' },
    { position: 4, title: 'R$ 2.000,00 no PIX', description: 'Transferência imediata' },
  ]);
  const [pixType, setPixType] = useState<PixKeyType>(PixKeyType.ALEATORIA);
  const [pixKey, setPixKey] = useState('98765432-abcd-ef01-2345-67890abcdef0');
  const [pixName, setPixName] = useState('Organização Oficial de Rifas');
  const [pixCity, setPixCity] = useState('Brasília');
  const [activateImmediately, setActivateImmediately] = useState(true);

  // Carregar lista de rifas
  const loadRifas = async (pageToLoad = 1) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/rifas?page=${pageToLoad}`);
      const data = await res.json();
      if (res.ok) {
        setRifas(data.data || []);
        setPage(data.pagination.page);
        setTotalPages(data.pagination.totalPages);
        setTotalItems(data.pagination.total);
      } else {
        if (res.status === 403 && data.error?.includes('Super-Administrador')) {
          setIsSuperadminRestricted(true);
        } else {
          setFeedback({ type: 'error', message: data.error || 'Erro ao carregar rifas.' });
        }
      }
    } catch (err) {
      setFeedback({ type: 'error', message: 'Erro de conexão ao carregar rifas.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRifas(page);
  }, [page]);

  // Atualizar array de prêmios quando totalPrizes muda
  const handleTotalPrizesChange = (count: number) => {
    setTotalPrizes(count);
    const updated: PrizeInput[] = [];
    for (let i = 1; i <= count; i++) {
      const existing = prizes.find((p) => p.position === i);
      if (existing) {
        updated.push(existing);
      } else {
        updated.push({
          position: i,
          title: `${i}º Prêmio da Rifa`,
          description: `Contemplação oficial do ${i}º prêmio`,
        });
      }
    }
    setPrizes(updated);
  };

  const handlePrizeFieldChange = (position: number, field: keyof PrizeInput, value: string) => {
    setPrizes((prev) =>
      prev.map((p) => (p.position === position ? { ...p, [field]: value } : p))
    );
  };

  // Submissão do Formulário de Nova Rifa
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/admin/rifas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          price: parseFloat(price),
          totalNumbers,
          minSalesPercent: Number(minSalesPercent),
          ticketType,
          namingTheme: ticketType === TicketType.NOMES ? namingTheme : null,
          totalPrizes,
          prizes,
          pixType,
          pixKey,
          pixName,
          pixCity,
          activateImmediately,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setFeedback({ type: 'success', message: data.message || 'Rifa criada com sucesso!' });
        setIsModalOpen(false);
        // Reset form
        setTitle('');
        setDescription('');
        loadRifas(1);
      } else {
        setFeedback({ type: 'error', message: data.error || 'Erro ao criar rifa.' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: 'Falha de comunicação ao criar rifa.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Ativar Rifa
  const handleActivateRifa = async (id: string) => {
    if (!confirm('Deseja ativar esta rifa como a principal em exibição pública?')) return;
    try {
      const res = await fetch(`/api/admin/rifas/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: RifaStatus.ATIVA }),
      });
      const data = await res.json();
      if (res.ok) {
        setFeedback({ type: 'success', message: 'Rifa ativada com sucesso!' });
        loadRifas(page);
      } else {
        setFeedback({ type: 'error', message: data.error || 'Erro ao ativar rifa.' });
      }
    } catch {
      setFeedback({ type: 'error', message: 'Erro de conexão ao ativar rifa.' });
    }
  };

  // Excluir Rifa (com dependência estrita e exclusão lógica)
  const handleDeleteRifa = async (id: string, rifaTitle: string) => {
    if (!confirm(`Tem certeza que deseja excluir a rifa "${rifaTitle}"? Esta ação aplicará a exclusão lógica se não houver reservas ou pagamentos vinculados.`)) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/rifas/${id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (res.ok) {
        setFeedback({ type: 'success', message: data.message || 'Rifa excluída com sucesso.' });
        loadRifas(page);
      } else {
        setFeedback({ type: 'error', message: data.error || 'Não foi possível excluir a rifa.' });
      }
    } catch {
      setFeedback({ type: 'error', message: 'Erro de conexão ao excluir rifa.' });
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
          O <strong>Super-Administrador</strong> gerencia a governança global, criação de organizações e auditoria do sistema, não possuindo acesso operacional direto às rifas e sorteios de tenants.
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Cada rifa deve ser criada e administrada exclusivamente pelo usuário administrador vinculado à sua respectiva organização.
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
      {/* Cabeçalho da Página */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Sparkles className="w-7 h-7 text-emerald-500" />
            Gerenciamento de Rifas
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Crie rifas com 100 a 500 nomes ou números, temas pré-definidos e quantidade configurável de prêmios.
          </p>
        </div>

        <button
          onClick={() => {
            setFeedback(null);
            setIsModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm shadow-lg shadow-emerald-600/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
        >
          <Plus className="w-5 h-5" />
          Criar Nova Rifa
        </button>
      </div>

      {/* Alertas de Feedback */}
      {feedback && (
        <div
          className={`p-4 rounded-xl flex items-center justify-between gap-3 text-sm font-medium ${
            feedback.type === 'success'
              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
              : 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/30'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-500 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            onClick={() => setFeedback(null)}
            className="text-xs underline hover:opacity-80"
          >
            Fechar
          </button>
        </div>
      )}

      {/* Tabela de Rifas */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="p-4 sm:p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Rifas Cadastradas ({totalItems})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Exibindo até 30 rifas por página conforme diretrizes do sistema
            </p>
          </div>
          <button
            onClick={() => loadRifas(page)}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title="Atualizar listagem"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {loading ? (
          <div className="p-12 flex flex-col items-center justify-center text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin text-emerald-500 mb-3" />
            <p className="text-sm">Carregando rifas do sistema...</p>
          </div>
        ) : rifas.length === 0 ? (
          <div className="p-12 text-center text-slate-500 dark:text-slate-400">
            <Sparkles className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
            <p className="text-base font-semibold text-slate-700 dark:text-slate-300">
              Nenhuma rifa cadastrada
            </p>
            <p className="text-xs mt-1">
              Clique em "Criar Nova Rifa" para configurar sua primeira rifa personalizada.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 text-xs uppercase font-semibold border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-6 py-4">Título & Tema</th>
                  <th className="px-4 py-4">Tipo</th>
                  <th className="px-4 py-4 text-center">Qtd. Nomes</th>
                  <th className="px-4 py-4 text-center">Prêmios</th>
                  <th className="px-4 py-4 text-right">Preço</th>
                  <th className="px-4 py-4 text-center">Vendas</th>
                  <th className="px-4 py-4 text-center">Status</th>
                  <th className="px-6 py-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                {rifas.map((rifa) => {
                  const isAtiva = rifa.status === RifaStatus.ATIVA;
                  return (
                    <tr
                      key={rifa.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div className="font-bold text-slate-900 dark:text-white text-base">
                          {rifa.title}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 mt-1">
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            {rifa.ticketType === TicketType.NOMES
                              ? NAMING_THEME_LABELS[rifa.namingTheme as NamingTheme] || rifa.namingTheme || 'Cidades'
                              : 'Numeração Sequencial'}
                          </span>
                          {rifa.slug && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
                              /r/{rifa.slug}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          {rifa.ticketType === TicketType.NOMES ? (
                            <>
                              <FileText className="w-3.5 h-3.5 text-emerald-500" />
                              Nomes
                            </>
                          ) : (
                            <>
                              <Hash className="w-3.5 h-3.5 text-blue-500" />
                              Números
                            </>
                          )}
                        </span>
                      </td>

                      <td className="px-4 py-4 text-center font-bold text-slate-900 dark:text-white">
                        {rifa.totalNumbers}
                      </td>

                      <td className="px-4 py-4 text-center">
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                          <Trophy className="w-4 h-4" />
                          {rifa.prizes?.length || rifa.totalPrizes || 4}
                        </span>
                      </td>

                      <td className="px-4 py-4 text-right font-semibold text-slate-900 dark:text-white">
                        R$ {rifa.price?.toFixed(2)}
                      </td>

                      <td className="px-4 py-4 text-center">
                        <div className="text-xs font-medium space-y-1">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {rifa.stats?.pagos || 0} de {rifa.totalNumbers} vendidos
                          </div>
                          <div className="flex items-center justify-center gap-1.5 text-[11px]">
                            <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                              {rifa.stats?.salesPercent || 0}% vendas
                            </span>
                            <span className="text-slate-300 dark:text-slate-600">•</span>
                            <span className="text-amber-600 dark:text-amber-400 font-bold">
                              {rifa.stats?.remainingPercent ?? Math.max(0, 100 - (rifa.stats?.salesPercent || 0))}% faltante
                            </span>
                          </div>
                          {Boolean(rifa.stats?.reservados) && (
                            <div className="text-[10px] text-amber-500 font-medium">
                              +{rifa.stats?.reservados} aguardando confirmação
                            </div>
                          )}
                          <div className="w-24 bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden mx-auto flex mt-1">
                            <div
                              className="bg-emerald-500 h-full"
                              style={{ width: `${Math.min(100, rifa.stats?.salesPercent || 0)}%` }}
                              title={`${rifa.stats?.salesPercent || 0}% vendas`}
                            ></div>
                            <div
                              className="bg-amber-400/50 h-full"
                              style={{ width: `${Math.min(100, rifa.stats?.remainingPercent ?? (100 - (rifa.stats?.salesPercent || 0)))}%` }}
                              title={`${rifa.stats?.remainingPercent ?? (100 - (rifa.stats?.salesPercent || 0))}% faltante`}
                            ></div>
                          </div>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                          Meta Sorteio: <strong className={rifa.stats?.canDraw ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}>{rifa.minSalesPercent || 0}%</strong>
                          {rifa.stats?.canDraw ? ' (Atingida)' : ' (Pendente)'}
                        </div>
                      </td>

                      <td className="px-4 py-4 text-center">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold ${
                            isAtiva
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                              : rifa.status === 'FINALIZADA'
                              ? 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                              : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {rifa.status}
                        </span>
                      </td>

                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {rifa.slug && (
                            <>
                              <button
                                onClick={() => handleCopyLink(rifa.slug)}
                                className="p-1.5 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                title="Copiar link compartilhável da rifa"
                              >
                                {copiedSlug === rifa.slug ? (
                                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                                ) : (
                                  <Copy className="w-4 h-4" />
                                )}
                              </button>
                              <a
                                href={`/r/${rifa.slug}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-1.5 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                title="Abrir página pública da rifa em nova aba"
                              >
                                <ExternalLink className="w-4 h-4" />
                              </a>
                            </>
                          )}

                          {!isAtiva && (
                            <button
                              onClick={() => handleActivateRifa(rifa.id)}
                              className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 transition-colors"
                              title="Tornar esta rifa ativa na página pública"
                            >
                              Ativar
                            </button>
                          )}

                          <Link
                            href={`/admin/bilhetes?rifaId=${rifa.id}`}
                            className="p-1.5 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            title="Gerenciar bilhetes desta rifa"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>

                          <Link
                            href={`/admin/sorteio?rifaId=${rifa.id}`}
                            className="p-1.5 text-slate-400 hover:text-amber-500 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            title="Ir para Sala de Sorteio desta rifa"
                          >
                            <Trophy className="w-4 h-4" />
                          </Link>

                          <button
                            onClick={() => handleDeleteRifa(rifa.id, rifa.title)}
                            className="p-1.5 text-rose-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                            title="Excluir rifa"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Paginação Limitada a 30 por página */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <div>
              Página <span className="font-bold">{page}</span> de{' '}
              <span className="font-bold">{totalPages}</span> ({totalItems} registros)
            </div>
            <div className="flex items-center gap-1">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:pointer-events-none transition-colors flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Anterior
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:pointer-events-none transition-colors flex items-center gap-1"
              >
                Próximo
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* MODAL DE CRIAÇÃO DE NOVA RIFA */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-3xl my-4 sm:my-8 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="p-4 sm:p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/30">
              <div>
                <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-500" />
                  Criar Nova Rifa
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Campos com <span className="text-red-500 font-bold">*</span> são obrigatórios.
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                ✕
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-5 sm:space-y-6 max-h-[82vh] overflow-y-auto">
              {/* Seção 1: Dados Básicos */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  1. Informações Principais
                </h4>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Título da Rifa <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ex: Rifa Beneficente 200 Cidades Brasileiras"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Descrição da Rifa <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Descreva o propósito da rifa, regras de contemplação e prazos..."
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Valor por Bilhete (R$) <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-2.5 text-sm text-slate-400 font-bold">
                        R$
                      </span>
                      <input
                        type="number"
                        step="0.50"
                        min="1"
                        required
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none font-semibold"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Quantidade de Bilhetes <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={totalNumbers}
                      onChange={(e) => setTotalNumbers(Number(e.target.value))}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none font-semibold"
                    >
                      {TICKET_QUANTITY_OPTIONS.map((qty) => (
                        <option key={qty} value={qty}>
                          {qty} Nomes / Bilhetes
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Percentual Mínimo de Vendas para Realizar o Sorteio (%) <span className="text-red-500">*</span>
                  </label>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    <div className="relative w-full sm:w-44">
                      <input
                        type="number"
                        min="1"
                        max="100"
                        required
                        value={minSalesPercent}
                        onChange={(e) => setMinSalesPercent(Math.max(1, Math.min(100, parseInt(e.target.value, 10) || 1)))}
                        className="w-full pl-4 pr-9 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none font-bold"
                      />
                      <span className="absolute right-3.5 top-2.5 text-sm text-slate-400 font-bold">
                        %
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs text-slate-400 font-medium mr-1">Sugestões:</span>
                      {[50, 70, 80, 90, 100].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setMinSalesPercent(preset)}
                          className={`px-3 py-1.5 text-xs rounded-xl font-bold border transition-all ${
                            minSalesPercent === preset
                              ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                          }`}
                        >
                          {preset}%
                        </button>
                      ))}
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
                    O sorteio só poderá ser realizado caso o percentual de bilhetes pagos atinja ou ultrapasse esse valor (ex: com 80%, em uma rifa de 200 nomes são necessários ao menos 160 nomes pagos).
                  </p>
                </div>
              </div>

              {/* Seção 2: Formato dos Bilhetes (Nomes vs Números) */}
              <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  2. Conteúdo dos Bilhetes (Nomes ou Números)
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setTicketType(TicketType.NOMES)}
                    className={`p-4 rounded-2xl border text-left flex items-start gap-3 transition-all ${
                      ticketType === TicketType.NOMES
                        ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20 ring-2 ring-emerald-500/20'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full border mt-0.5 flex items-center justify-center ${
                        ticketType === TicketType.NOMES
                          ? 'border-emerald-500 bg-emerald-500 text-white'
                          : 'border-slate-400'
                      }`}
                    >
                      {ticketType === TicketType.NOMES && (
                        <div className="w-1.5 h-1.5 rounded-full bg-white" />
                      )}
                    </div>
                    <div>
                      <div className="font-bold text-sm text-slate-900 dark:text-white">
                        Nomes Temáticos
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Cidades, pessoas, carros, animais, etc.
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTicketType(TicketType.NUMEROS)}
                    className={`p-4 rounded-2xl border text-left flex items-start gap-3 transition-all ${
                      ticketType === TicketType.NUMEROS
                        ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20 ring-2 ring-emerald-500/20'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full border mt-0.5 flex items-center justify-center ${
                        ticketType === TicketType.NUMEROS
                          ? 'border-emerald-500 bg-emerald-500 text-white'
                          : 'border-slate-400'
                      }`}
                    >
                      {ticketType === TicketType.NUMEROS && (
                        <div className="w-1.5 h-1.5 rounded-full bg-white" />
                      )}
                    </div>
                    <div>
                      <div className="font-bold text-sm text-slate-900 dark:text-white">
                        Números Sequenciais
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Numeração de 1 até {totalNumbers}
                      </div>
                    </div>
                  </button>
                </div>

                {/* Seleção do Tema Pré-definido quando for NOMES */}
                {ticketType === TicketType.NOMES && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Tema de Nomes Pré-definido <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={namingTheme}
                      onChange={(e) => setNamingTheme(e.target.value as NamingTheme)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none font-semibold"
                    >
                      {Object.values(NamingTheme).map((theme) => (
                        <option key={theme} value={theme}>
                          {NAMING_THEME_LABELS[theme]}
                        </option>
                      ))}
                    </select>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      O sistema selecionará automaticamente os {totalNumbers} primeiros itens do catálogo de 500 nomes.
                    </p>
                  </div>
                )}
              </div>

              {/* Seção 3: Configuração de Prêmios */}
              <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    3. Quantidade e Configuração de Prêmios
                  </h4>
                  <div className="flex items-center gap-2">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      Total de Prêmios <span className="text-red-500">*</span>:
                    </label>
                    <select
                      value={totalPrizes}
                      onChange={(e) => handleTotalPrizesChange(Number(e.target.value))}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                        <option key={n} value={n}>
                          {n} {n === 1 ? 'Prêmio' : 'Prêmios'}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-3">
                  {prizes.map((p) => (
                    <div
                      key={p.position}
                      className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/60 space-y-2"
                    >
                      <div className="flex items-center gap-2 text-xs font-bold text-amber-600 dark:text-amber-400">
                        <Trophy className="w-4 h-4" />
                        {p.position}º Lugar
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div>
                          <input
                            type="text"
                            required
                            placeholder={`Título do ${p.position}º Prêmio`}
                            value={p.title}
                            onChange={(e) =>
                              handlePrizeFieldChange(p.position, 'title', e.target.value)
                            }
                            className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                          />
                        </div>
                        <div>
                          <input
                            type="text"
                            placeholder="Descrição / Valor estimado (ex: Ou R$ 10.000 no PIX)"
                            value={p.description}
                            onChange={(e) =>
                              handlePrizeFieldChange(p.position, 'description', e.target.value)
                            }
                            className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Seção 4: Dados do Pagamento PIX */}
              <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  4. Dados do Pagamento PIX
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Tipo de Chave PIX <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={pixType}
                      onChange={(e) => setPixType(e.target.value as PixKeyType)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    >
                      {Object.values(PixKeyType).map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Chave PIX <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={pixKey}
                      onChange={(e) => setPixKey(e.target.value)}
                      placeholder="Chave PIX para recebimento"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Nome do Favorecido <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={pixName}
                      onChange={(e) => setPixName(e.target.value)}
                      placeholder="Nome completo do titular da conta"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Cidade do Favorecido <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={pixCity}
                      onChange={(e) => setPixCity(e.target.value)}
                      placeholder="Ex: São Paulo"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activateImmediately}
                      onChange={(e) => setActivateImmediately(e.target.checked)}
                      className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300 dark:border-slate-700"
                    />
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      Ativar esta rifa imediatamente como a rifa oficial na página pública inicial
                    </span>
                  </label>
                </div>
              </div>

              {/* Botões de Ação do Modal */}
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-lg shadow-emerald-600/20 disabled:opacity-50 transition-all flex items-center gap-2"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Gerando Rifa e Bilhetes...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      Criar Rifa Agora
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
