'use client';

import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import {
  Trophy,
  Sparkles,
  Edit,
  Save,
  X,
  AlertCircle,
  CheckCircle2,
  Dice5,
  RotateCcw,
  ShieldCheck,
  Lock,
  Percent,
  Check,
  Building2,
} from 'lucide-react';
import Link from 'next/link';
import { formatCurrency, formatDateTime } from '@/lib/utils';

interface Prize {
  id: string;
  position: number;
  title: string;
  description: string;
  value: number | null;
  imageUrl: string | null;
  winnerTicketId: string | null;
  drawnAt: string | null;
  winnerTicket?: {
    number: number;
    displayName: string;
    buyerName: string;
    buyerPhone: string;
  } | null;
}

interface RifaInfo {
  id: string;
  title: string;
  totalNumbers: number;
  minSalesPercent: number;
  status: string;
  paidCount: number;
  reservedCount: number;
  salesPercent: number;
  canDraw: boolean;
}

export default function SorteioAdminPage() {
  const [prizes, setPrizes] = useState<Prize[]>([]);
  const [rifaInfo, setRifaInfo] = useState<RifaInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [drawingPosition, setDrawingPosition] = useState<number | null>(null);
  const [drawingAll, setDrawingAll] = useState(false);
  const [drawError, setDrawError] = useState<string | null>(null);
  const [editingPrize, setEditingPrize] = useState<Prize | null>(null);
  const [isSuperadminRestricted, setIsSuperadminRestricted] = useState(false);

  // Modais de confirmação customizados (substituem confirm e alert do navegador)
  const [isDrawAllModalOpen, setIsDrawAllModalOpen] = useState(false);
  const [resetModalData, setResetModalData] = useState<{
    isOpen: boolean;
    prizeId?: string;
    prizePosition?: number;
  } | null>(null);
  const [salesBlockedModal, setSalesBlockedModal] = useState<{
    isOpen: boolean;
    minPercent: number;
    currentPercent: number;
    paidCount: number;
    totalNumbers: number;
  } | null>(null);
  const [feedbackModal, setFeedbackModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    type: 'success' | 'error' | 'warning';
  } | null>(null);

  // Campos de edição com asterisco vermelho obrigatório
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editValue, setEditValue] = useState('');
  const [editImage, setEditImage] = useState('');
  const [savingPrize, setSavingPrize] = useState(false);

  useEffect(() => {
    fetchPrizes();
  }, []);

  const fetchPrizes = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin/prizes');
      const json = await res.json();
      if (res.ok) {
        setPrizes(json.prizes || []);
        setRifaInfo(json.rifa || null);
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

  const triggerConfetti = () => {
    confetti({
      particleCount: 150,
      spread: 80,
      origin: { y: 0.6 },
    });
  };

  // Verifica se o sorteio está liberado pelo percentual mínimo
  const checkCanDraw = (): boolean => {
    if (!rifaInfo) return true;
    if (rifaInfo.minSalesPercent > 0 && !rifaInfo.canDraw) {
      setSalesBlockedModal({
        isOpen: true,
        minPercent: rifaInfo.minSalesPercent,
        currentPercent: rifaInfo.salesPercent,
        paidCount: rifaInfo.paidCount,
        totalNumbers: rifaInfo.totalNumbers,
      });
      return false;
    }
    return true;
  };

  // Sortear prêmio individual
  const handleDrawPrize = async (prize: Prize) => {
    if (!checkCanDraw()) return;

    try {
      setDrawingPosition(prize.position);
      setDrawError(null);

      const res = await fetch('/api/admin/sorteio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prizeId: prize.id, mode: 'ONLY_PAID' }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (data.minSalesPercent) {
          setSalesBlockedModal({
            isOpen: true,
            minPercent: data.minSalesPercent,
            currentPercent: data.currentSalesPercent || 0,
            paidCount: data.paidCount || 0,
            totalNumbers: data.totalNumbers || 0,
          });
          return;
        }
        throw new Error(data.error || 'Erro ao sortear prêmio');
      }

      triggerConfetti();
      await fetchPrizes();
    } catch (err: any) {
      setDrawError(err.message || 'Erro no sorteio');
      setFeedbackModal({
        isOpen: true,
        title: 'Aviso de Sorteio',
        message: err.message || 'Erro no sorteio',
        type: 'error',
      });
    } finally {
      setDrawingPosition(null);
    }
  };

  // Abrir modal de confirmação para sortear todos
  const handleOpenDrawAllModal = () => {
    if (!checkCanDraw()) return;
    setIsDrawAllModalOpen(true);
  };

  // Executar o sorteio de todos os prêmios após confirmação no modal do sistema
  const handleConfirmDrawAll = async () => {
    setIsDrawAllModalOpen(false);

    try {
      setDrawingAll(true);
      setDrawError(null);

      const res = await fetch('/api/admin/sorteio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'DRAW_ALL', mode: 'ONLY_PAID' }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (data.minSalesPercent) {
          setSalesBlockedModal({
            isOpen: true,
            minPercent: data.minSalesPercent,
            currentPercent: data.currentSalesPercent || 0,
            paidCount: data.paidCount || 0,
            totalNumbers: data.totalNumbers || 0,
          });
          return;
        }
        throw new Error(data.error || 'Erro ao sortear prêmios');
      }

      triggerConfetti();
      setTimeout(triggerConfetti, 500);
      await fetchPrizes();
    } catch (err: any) {
      setDrawError(err.message || 'Erro no sorteio');
      setFeedbackModal({
        isOpen: true,
        title: 'Falha no Sorteio',
        message: err.message || 'Não foi possível realizar o sorteio de todos os prêmios.',
        type: 'error',
      });
    } finally {
      setDrawingAll(false);
    }
  };

  // Abrir modal de confirmação de reinício
  const handleOpenResetModal = (prizeId?: string, prizePosition?: number) => {
    setResetModalData({
      isOpen: true,
      prizeId,
      prizePosition,
    });
  };

  // Executar reinício após confirmação no modal do sistema
  const handleConfirmReset = async () => {
    if (!resetModalData) return;
    const { prizeId } = resetModalData;
    setResetModalData(null);

    try {
      const res = await fetch('/api/admin/sorteio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'RESET', prizeId }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao reiniciar sorteio');
      await fetchPrizes();
    } catch (e: any) {
      setFeedbackModal({
        isOpen: true,
        title: 'Erro ao Reiniciar',
        message: e.message || 'Erro ao reiniciar o sorteio.',
        type: 'error',
      });
    }
  };

  const handleOpenEdit = (p: Prize) => {
    setEditingPrize(p);
    setEditTitle(p.title);
    setEditDesc(p.description);
    setEditValue(p.value ? p.value.toString() : '');
    setEditImage(p.imageUrl || '');
  };

  const handleSavePrize = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPrize) return;

    try {
      setSavingPrize(true);
      const res = await fetch('/api/admin/prizes', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingPrize.id,
          title: editTitle,
          description: editDesc,
          value: editValue,
          imageUrl: editImage,
        }),
      });

      if (!res.ok) throw new Error('Falha ao salvar prêmio');
      setEditingPrize(null);
      await fetchPrizes();
    } catch (e: any) {
      setFeedbackModal({
        isOpen: true,
        title: 'Erro de Salvamento',
        message: e.message || 'Erro ao salvar alterações no prêmio.',
        type: 'error',
      });
    } finally {
      setSavingPrize(false);
    }
  };

  const totalDrawnCount = prizes.filter((p) => p.winnerTicketId).length;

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
          O <strong>Super-Administrador</strong> não possui acesso operacional direto à realização e sorteio de prêmios de tenants.
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          A realização e validação dos sorteios cabe unicamente ao administrador vinculado a cada organização.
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
    <div className="space-y-8">
      {/* Header com Ações Globais */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <Trophy className="w-7 h-7 text-amber-500" />
            Sala de Sorteio ({prizes.length} Prêmios Configurados)
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Garantia de {prizes.length} nomes/números contemplados distintos (sem repetição de bilhete).
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {totalDrawnCount < prizes.length && (
            <button
              onClick={handleOpenDrawAllModal}
              disabled={drawingAll}
              className="px-4 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 disabled:opacity-50 text-slate-950 font-black text-xs rounded-xl shadow-lg shadow-amber-500/20 transition-all flex items-center gap-1.5"
            >
              <Dice5 className="w-4 h-4" />
              <span>{drawingAll ? 'Sorteando...' : `Sortear Todos os ${prizes.length} Prêmios`}</span>
            </button>
          )}

          {totalDrawnCount > 0 && (
            <button
              onClick={() => handleOpenResetModal()}
              className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs rounded-xl border border-slate-200 dark:border-slate-700 transition-colors flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reiniciar Sorteios</span>
            </button>
          )}
        </div>
      </div>

      {/* Card de Regra de Percentual Mínimo de Vendas */}
      {rifaInfo && rifaInfo.minSalesPercent > 0 && (
        <div
          className={`p-4 sm:p-6 rounded-2xl border transition-all ${
            rifaInfo.canDraw
              ? 'bg-emerald-500/10 border-emerald-500/30'
              : 'bg-amber-500/10 border-amber-500/30'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-lg shadow-md shrink-0 ${
                  rifaInfo.canDraw
                    ? 'bg-emerald-500 text-white'
                    : 'bg-amber-500 text-slate-950'
                }`}
              >
                {rifaInfo.canDraw ? <Check className="w-6 h-6" /> : <Lock className="w-6 h-6" />}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                    Meta de Vendas para Liberação do Sorteio: {rifaInfo.minSalesPercent}%
                  </h3>
                  <span
                    className={`text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase ${
                      rifaInfo.canDraw
                        ? 'bg-emerald-600 text-white'
                        : 'bg-amber-500 text-slate-950'
                    }`}
                  >
                    {rifaInfo.canDraw ? 'Sorteio Liberado' : 'Sorteio Bloqueado'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                  {rifaInfo.canDraw
                    ? `Parabéns! O percentual de vendas atingiu ${rifaInfo.salesPercent}% (${rifaInfo.paidCount} de ${rifaInfo.totalNumbers} bilhetes pagos). O sorteio pode ser realizado normalmente.`
                    : `O sorteio só poderá ser realizado após atingir ${rifaInfo.minSalesPercent}% dos bilhetes pagos. No momento: ${rifaInfo.salesPercent}% (${rifaInfo.paidCount} de ${rifaInfo.totalNumbers} bilhetes pagos).`}
                </p>
              </div>
            </div>

            <div className="sm:text-right shrink-0">
              <span className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                {rifaInfo.salesPercent}%
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 block font-bold">
                de {rifaInfo.minSalesPercent}% exigidos
              </span>
            </div>
          </div>

          {/* Barra de Progresso da Meta */}
          <div className="mt-4 w-full bg-slate-200 dark:bg-slate-700 h-2.5 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-500 ${
                rifaInfo.canDraw ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
              style={{
                width: `${Math.min(100, Math.round((rifaInfo.salesPercent / rifaInfo.minSalesPercent) * 100))}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Card de Status dos Contemplados */}
      <div className="p-4 sm:p-6 rounded-2xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center font-black text-lg shadow-md shrink-0">
            {totalDrawnCount}/{prizes.length}
          </div>
          <div>
            <h2 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              Previsão de {prizes.length} Ganhadores Distintos
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Cada um dos {prizes.length} prêmios contempla um nome/número diferente. Bilhetes já premiados são automaticamente excluídos dos sorteios seguintes.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">
          <span className="px-3 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            {totalDrawnCount === prizes.length
              ? '🎉 Todos os prêmios já foram contemplados!'
              : `${prizes.length - totalDrawnCount} prêmio(s) aguardando sorteio`}
          </span>
        </div>
      </div>

      {drawError && (
        <div className="p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-xl text-xs text-red-600 dark:text-red-400 flex items-center gap-2">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{drawError}</span>
        </div>
      )}

      {/* Grid dos Prêmios */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {prizes.map((p) => {
          const isWinner = Boolean(p.winnerTicketId && p.winnerTicket);
          const isDrawing = drawingPosition === p.position;

          return (
            <div
              key={p.id}
              className={`rounded-3xl border transition-all overflow-hidden flex flex-col justify-between ${
                isWinner
                  ? 'bg-amber-500/5 border-amber-500/40 shadow-lg shadow-amber-500/10 ring-1 ring-amber-500/30'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm'
              }`}
            >
              <div>
                <div className="relative h-48 w-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  {p.imageUrl ? (
                    <img
                      src={p.imageUrl}
                      alt={p.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                      <Trophy className="w-12 h-12" />
                    </div>
                  )}

                  <div className="absolute top-3 left-3 px-3 py-1 rounded-xl bg-amber-500 text-slate-950 font-black text-xs shadow-md">
                    {p.position}º Prêmio
                  </div>

                  <div className="absolute top-3 right-3 flex items-center gap-1.5">
                    {isWinner && (
                      <button
                        onClick={() => handleOpenResetModal(p.id, p.position)}
                        className="p-2 rounded-xl bg-red-600/90 hover:bg-red-600 text-white transition-colors shadow-md text-xs font-bold flex items-center gap-1"
                        title="Reiniciar este sorteio"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    )}

                    <button
                      onClick={() => handleOpenEdit(p)}
                      className="p-2 rounded-xl bg-white/80 dark:bg-slate-900/80 backdrop-blur-md text-slate-700 dark:text-slate-200 hover:text-emerald-500 transition-colors shadow-md"
                      title="Editar informações do prêmio"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="p-6 space-y-4">
                  <div className="min-w-0">
                    <h3 className="font-black text-lg text-slate-900 dark:text-white break-words">
                      {p.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 break-words line-clamp-3">
                      {p.description}
                    </p>
                    {p.value && (
                      <div className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400 mt-2">
                        Valor Estimado: {formatCurrency(p.value)}
                      </div>
                    )}
                  </div>

                  {/* Informações do Nome Contemplado */}
                  {isWinner ? (
                    <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-2 overflow-hidden">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-black text-sm">
                          <Sparkles className="w-4 h-4" />
                          <span>Nome Contemplado ({p.position}º Prêmio)</span>
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500 text-slate-950">
                          #{p.winnerTicket?.number}
                        </span>
                      </div>
                      <div className="text-xs space-y-1 text-slate-800 dark:text-slate-200">
                        <p className="text-base font-black text-slate-900 dark:text-white break-words">
                          🏆 {p.winnerTicket?.displayName}
                        </p>
                        <p className="break-words">
                          <strong>Ganhador(a):</strong> {p.winnerTicket?.buyerName}
                        </p>
                        <p className="break-words">
                          <strong>Telefone / WhatsApp:</strong> {p.winnerTicket?.buyerPhone}
                        </p>
                        <p className="text-[10px] text-slate-500">
                          Sorteado em: {formatDateTime(p.drawnAt)}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400">
                      Aguardando sorteio deste prêmio. Concorrem apenas bilhetes pagos não contemplados nos outros prêmios.
                    </div>
                  )}
                </div>
              </div>

              {/* Botão de Sortear Individual */}
              <div className="p-6 pt-0">
                {!isWinner ? (
                  <button
                    onClick={() => handleDrawPrize(p)}
                    disabled={isDrawing || drawingAll}
                    className="w-full py-3 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-slate-950 font-black rounded-xl shadow-lg shadow-amber-500/20 transition-all flex items-center justify-center gap-2 text-sm"
                  >
                    {isDrawing ? (
                      <>
                        <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                        <span>Sorteando {p.position}º Nome...</span>
                      </>
                    ) : (
                      <>
                        <Dice5 className="w-5 h-5" />
                        <span>Sortear {p.position}º Nome Contemplado</span>
                      </>
                    )}
                  </button>
                ) : (
                  <div className="text-center py-2 text-xs font-bold text-amber-600 dark:text-amber-400 flex items-center justify-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Nome Contemplado e Gravado em Auditoria</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* ============================================================ */}
      {/* MODAL 1: CONFIRMAÇÃO DO SORTEIO DE TODOS OS PRÊMIOS (SISTEMA) */}
      {/* ============================================================ */}
      {isDrawAllModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 max-w-lg w-full p-6 sm:p-8 shadow-2xl space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <Dice5 className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white">
                    Confirmar Sorteio dos {prizes.length} Prêmios
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Sorteio automatizado e sequencial dos prêmios
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsDrawAllModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-sm text-slate-700 dark:text-slate-300">
              <p>
                Deseja realizar o sorteio de <strong>TODOS OS {prizes.length} PRÊMIOS</strong> em sequência, contemplando <strong>{prizes.length} nomes/números distintos</strong>?
              </p>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Bilhetes Pagos no Sistema:</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {rifaInfo?.paidCount || 0} de {rifaInfo?.totalNumbers || 0} ({rifaInfo?.salesPercent || 0}%)
                  </span>
                </div>
                {rifaInfo && rifaInfo.minSalesPercent > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Meta Mínima Definida:</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                      {rifaInfo.minSalesPercent}% (Atingida ✅)
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between border-t border-slate-200 dark:border-slate-700 pt-2">
                  <span className="text-slate-500 dark:text-slate-400">Prêmios a Contemplar:</span>
                  <span className="font-black text-amber-500">
                    {prizes.filter((p) => !p.winnerTicketId).length} prêmios pendentes
                  </span>
                </div>
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400">
                🔒 O sorteio utiliza algoritmo criptográfico e todos os nomes contemplados serão registrados no módulo de auditoria com data e hora.
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsDrawAllModalOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDrawAll}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black text-xs shadow-lg shadow-amber-500/20 transition-all flex items-center gap-2"
              >
                <Dice5 className="w-4 h-4" />
                <span>Confirmar e Sortear Agora</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 2: BLOQUEIO POR META MÍNIMA DE VENDAS NÃO ATINGIDA     */}
      {/* ============================================================ */}
      {salesBlockedModal?.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-6 sm:p-8 shadow-2xl space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <Lock className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white">
                  Meta Mínima de Vendas Não Atingida
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Condição obrigatória para realização do sorteio
                </p>
              </div>
            </div>

            <div className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
              <p>
                O sorteio desta rifa está configurado para ser realizado apenas quando atingir ou ultrapassar <strong>{salesBlockedModal.minPercent}%</strong> dos bilhetes vendidos e pagos.
              </p>

              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-600 dark:text-slate-400">Percentual Atual:</span>
                  <span className="font-black text-amber-600 dark:text-amber-400 text-sm">
                    {salesBlockedModal.currentPercent}% ({salesBlockedModal.paidCount} de {salesBlockedModal.totalNumbers} pagos)
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-600 dark:text-slate-400">Meta Exigida:</span>
                  <span className="font-black text-slate-900 dark:text-white text-sm">
                    {salesBlockedModal.minPercent}%
                  </span>
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden mt-1">
                  <div
                    className="bg-amber-500 h-full"
                    style={{
                      width: `${Math.min(100, Math.round((salesBlockedModal.currentPercent / salesBlockedModal.minPercent) * 100))}%`,
                    }}
                  />
                </div>
              </div>

              <p className="text-slate-500 dark:text-slate-400">
                Aguarde o recebimento e aprovação de novos bilhetes ou edite a rifa caso deseje flexibilizar o percentual mínimo.
              </p>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setSalesBlockedModal(null)}
                className="px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-100 text-white dark:text-slate-950 font-bold text-xs transition-colors"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 3: CONFIRMAÇÃO DE REINÍCIO DE SORTEIOS                 */}
      {/* ============================================================ */}
      {resetModalData?.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-6 sm:p-8 shadow-2xl space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/20 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <RotateCcw className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white">
                  Confirmar Reinício do Sorteio
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {resetModalData.prizePosition
                    ? `Reiniciar ${resetModalData.prizePosition}º Prêmio`
                    : 'Reiniciar Todos os Prêmios'}
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              {resetModalData.prizePosition
                ? `Tem certeza que deseja reiniciar o sorteio do ${resetModalData.prizePosition}º prêmio? O bilhete contemplado será desvinculado e o prêmio ficará disponível para novo sorteio.`
                : 'Tem certeza que deseja REINICIAR O SORTEIO DE TODOS OS PRÊMIOS? Todos os contemplados atuais serão desvinculados da rifa.'}
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setResetModalData(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-lg shadow-rose-600/20 transition-all flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Sim, Reiniciar Sorteio</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 4: FEEDBACK / MENSAGENS GERAIS DO SISTEMA              */}
      {/* ============================================================ */}
      {feedbackModal?.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-6 sm:p-8 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                  feedbackModal.type === 'success'
                    ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                    : feedbackModal.type === 'error'
                    ? 'bg-rose-500/20 text-rose-600 dark:text-rose-400'
                    : 'bg-amber-500/20 text-amber-600 dark:text-amber-400'
                }`}
              >
                {feedbackModal.type === 'success' ? (
                  <CheckCircle2 className="w-5 h-5" />
                ) : (
                  <AlertCircle className="w-5 h-5" />
                )}
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  {feedbackModal.title}
                </h3>
              </div>
            </div>

            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              {feedbackModal.message}
            </p>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setFeedbackModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-100 text-white dark:text-slate-950 font-bold text-xs transition-colors"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 5: EDIÇÃO DO PRÊMIO                                    */}
      {/* ============================================================ */}
      {editingPrize && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-6 sm:p-8 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                Editar {editingPrize.position}º Prêmio
              </h3>
              <button
                onClick={() => setEditingPrize(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePrize} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Título do Prêmio <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Descrição <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Valor Estimado (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  URL da Imagem
                </label>
                <input
                  type="url"
                  value={editImage}
                  onChange={(e) => setEditImage(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingPrize(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingPrize}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1.5"
                >
                  <Save className="w-4 h-4" />
                  <span>Salvar Alterações</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
