'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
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
  Check,
  Building2,
  Ticket,
  ExternalLink,
  Settings2,
  DollarSign,
  ChevronDown,
  Percent,
} from 'lucide-react';
import Link from 'next/link';
import { formatCurrency, formatDateTime } from '@/lib/utils';
import { RifaStatus, PixKeyType } from '@/lib/types/enums';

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

interface RifaSummary {
  id: string;
  title: string;
  status: string;
  totalNumbers: number;
  price: number;
  minSalesPercent: number;
  slug: string | null;
}

interface RifaInfo {
  id: string;
  title: string;
  description: string;
  price: number;
  totalNumbers: number;
  minSalesPercent: number;
  status: string;
  slug: string | null;
  pixKey: string;
  pixType: string;
  pixName: string;
  pixCity: string;
  paidCount: number;
  reservedCount: number;
  salesPercent: number;
  canDraw: boolean;
}

function SorteioContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const rifaIdParam = searchParams.get('rifaId');

  const [rifas, setRifas] = useState<RifaSummary[]>([]);
  const [selectedRifaId, setSelectedRifaId] = useState<string>(rifaIdParam || '');
  const [prizes, setPrizes] = useState<Prize[]>([]);
  const [rifaInfo, setRifaInfo] = useState<RifaInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [drawingPosition, setDrawingPosition] = useState<number | null>(null);
  const [drawingAll, setDrawingAll] = useState(false);
  const [drawError, setDrawError] = useState<string | null>(null);
  const [isSuperadminRestricted, setIsSuperadminRestricted] = useState(false);

  // Modais de confirmação e alertas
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

  // Modal e estados de edição da Rifa
  const [isEditRifaModalOpen, setIsEditRifaModalOpen] = useState(false);
  const [savingRifa, setSavingRifa] = useState(false);
  const [editRifaTitle, setEditRifaTitle] = useState('');
  const [editRifaDesc, setEditRifaDesc] = useState('');
  const [editRifaPrice, setEditRifaPrice] = useState('');
  const [editRifaMinSalesPercent, setEditRifaMinSalesPercent] = useState(0);
  const [editRifaStatus, setEditRifaStatus] = useState('ATIVA');
  const [editRifaPixType, setEditRifaPixType] = useState('ALEATORIA');
  const [editRifaPixKey, setEditRifaPixKey] = useState('');
  const [editRifaPixName, setEditRifaPixName] = useState('');
  const [editRifaPixCity, setEditRifaPixCity] = useState('');

  // Modal e estados de edição de Prêmio
  const [editingPrize, setEditingPrize] = useState<Prize | null>(null);
  const [editPrizeTitle, setEditPrizeTitle] = useState('');
  const [editPrizeDesc, setEditPrizeDesc] = useState('');
  const [editPrizeValue, setEditPrizeValue] = useState('');
  const [editPrizeImage, setEditPrizeImage] = useState('');
  const [savingPrize, setSavingPrize] = useState(false);

  useEffect(() => {
    fetchPrizes(selectedRifaId);
  }, [selectedRifaId]);

  // Sincroniza parâmetro da URL quando mudar externamente
  useEffect(() => {
    if (rifaIdParam && rifaIdParam !== selectedRifaId) {
      setSelectedRifaId(rifaIdParam);
    }
  }, [rifaIdParam]);

  const fetchPrizes = async (targetId?: string) => {
    try {
      setLoading(true);
      const url = targetId
        ? `/api/admin/prizes?rifaId=${encodeURIComponent(targetId)}`
        : '/api/admin/prizes';
      const res = await fetch(url);
      const json = await res.json();
      if (res.ok) {
        setPrizes(json.prizes || []);
        setRifaInfo(json.rifa || null);
        if (json.rifas && Array.isArray(json.rifas)) {
          setRifas(json.rifas);
        }
        if (json.rifa?.id && json.rifa.id !== selectedRifaId) {
          setSelectedRifaId(json.rifa.id);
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

  const handleSelectRifa = (newRifaId: string) => {
    setSelectedRifaId(newRifaId);
    router.push(`/admin/sorteio?rifaId=${encodeURIComponent(newRifaId)}`);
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
        body: JSON.stringify({
          prizeId: prize.id,
          rifaId: rifaInfo?.id,
          mode: 'ONLY_PAID',
        }),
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
      await fetchPrizes(selectedRifaId);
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

  // Executar o sorteio de todos os prêmios da rifa selecionada
  const handleConfirmDrawAll = async () => {
    setIsDrawAllModalOpen(false);

    try {
      setDrawingAll(true);
      setDrawError(null);

      const res = await fetch('/api/admin/sorteio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'DRAW_ALL',
          rifaId: rifaInfo?.id,
          mode: 'ONLY_PAID',
        }),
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
      await fetchPrizes(selectedRifaId);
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

  // Executar reinício após confirmação
  const handleConfirmReset = async () => {
    if (!resetModalData) return;
    const { prizeId } = resetModalData;
    setResetModalData(null);

    try {
      const res = await fetch('/api/admin/sorteio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'RESET',
          prizeId,
          rifaId: rifaInfo?.id,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao reiniciar sorteio');
      await fetchPrizes(selectedRifaId);
    } catch (e: any) {
      setFeedbackModal({
        isOpen: true,
        title: 'Erro ao Reiniciar',
        message: e.message || 'Erro ao reiniciar o sorteio.',
        type: 'error',
      });
    }
  };

  // Abrir modal de edição dos dados da Rifa
  const handleOpenEditRifa = () => {
    if (!rifaInfo) return;
    setEditRifaTitle(rifaInfo.title || '');
    setEditRifaDesc(rifaInfo.description || '');
    setEditRifaPrice(rifaInfo.price ? rifaInfo.price.toString() : '20.00');
    setEditRifaMinSalesPercent(rifaInfo.minSalesPercent || 0);
    setEditRifaStatus(rifaInfo.status || 'ATIVA');
    setEditRifaPixType(rifaInfo.pixType || 'ALEATORIA');
    setEditRifaPixKey(rifaInfo.pixKey || '');
    setEditRifaPixName(rifaInfo.pixName || '');
    setEditRifaPixCity(rifaInfo.pixCity || '');
    setIsEditRifaModalOpen(true);
  };

  // Salvar alterações nos dados da Rifa
  const handleSaveRifa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rifaInfo) return;

    try {
      setSavingRifa(true);
      const res = await fetch(`/api/admin/rifas/${rifaInfo.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: editRifaTitle,
          description: editRifaDesc,
          price: parseFloat(editRifaPrice),
          minSalesPercent: editRifaMinSalesPercent,
          status: editRifaStatus,
          pixType: editRifaPixType,
          pixKey: editRifaPixKey,
          pixName: editRifaPixName,
          pixCity: editRifaPixCity,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao salvar alterações da rifa');

      setIsEditRifaModalOpen(false);
      setFeedbackModal({
        isOpen: true,
        title: 'Rifa Atualizada',
        message: 'Os dados da rifa foram atualizados com sucesso no sistema!',
        type: 'success',
      });
      await fetchPrizes(rifaInfo.id);
    } catch (err: any) {
      setFeedbackModal({
        isOpen: true,
        title: 'Erro de Atualização',
        message: err.message || 'Não foi possível salvar os dados da rifa.',
        type: 'error',
      });
    } finally {
      setSavingRifa(false);
    }
  };

  // Abrir modal de edição do Prêmio
  const handleOpenEditPrize = (p: Prize) => {
    setEditingPrize(p);
    setEditPrizeTitle(p.title);
    setEditPrizeDesc(p.description);
    setEditPrizeValue(p.value ? p.value.toString() : '');
    setEditPrizeImage(p.imageUrl || '');
  };

  // Salvar Prêmio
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
          title: editPrizeTitle,
          description: editPrizeDesc,
          value: editPrizeValue,
          imageUrl: editPrizeImage,
        }),
      });

      if (!res.ok) throw new Error('Falha ao salvar prêmio');
      setEditingPrize(null);
      await fetchPrizes(selectedRifaId);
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
    <div className="space-y-6">
      {/* SELETOR DE RIFAS E AÇÕES RÁPIDAS NO TOPO */}
      <div className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex-1 min-w-0">
          <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5 flex items-center gap-1.5">
            <Trophy className="w-3.5 h-3.5 text-amber-500" />
            <span>Alternar Rifa em Gerenciamento / Sorteio:</span>
          </label>
          <div className="relative max-w-md">
            <select
              value={selectedRifaId}
              onChange={(e) => handleSelectRifa(e.target.value)}
              className="w-full appearance-none pl-3 pr-10 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-bold text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 transition-all cursor-pointer"
            >
              {rifas.map((r) => (
                <option key={r.id} value={r.id}>
                  [{r.status}] {r.title} ({r.totalNumbers} bilhetes - {formatCurrency(r.price)})
                </option>
              ))}
              {rifas.length === 0 && (
                <option value="">Nenhuma rifa cadastrada nesta organização</option>
              )}
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        {rifaInfo && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* Botão de Edição dos Dados da Rifa Selecionada */}
            <button
              onClick={handleOpenEditRifa}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs border border-slate-200 dark:border-slate-700 transition-all flex items-center gap-1.5"
              title="Editar dados da rifa (Título, Preço, Meta %, PIX)"
            >
              <Settings2 className="w-3.5 h-3.5 text-amber-500" />
              <span>Editar Dados da Rifa</span>
            </button>

            {/* Link Direto para Gestão de Bilhetes desta Rifa */}
            <Link
              href={`/admin/bilhetes?rifaId=${rifaInfo.id}`}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs border border-slate-200 dark:border-slate-700 transition-all flex items-center gap-1.5"
              title="Gerenciar bilhetes desta rifa"
            >
              <Ticket className="w-3.5 h-3.5 text-blue-500" />
              <span>Gerenciar Bilhetes</span>
            </Link>

            {/* Link para Visualizar Página Pública da Rifa */}
            <Link
              href={`/r/${rifaInfo.slug || rifaInfo.id}`}
              target="_blank"
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs border border-slate-200 dark:border-slate-700 transition-all flex items-center gap-1.5"
              title="Visualizar a página pública da rifa"
            >
              <ExternalLink className="w-3.5 h-3.5 text-emerald-500" />
              <span>Página Pública</span>
            </Link>
          </div>
        )}
      </div>

      {/* BANNER DETALHADO DA RIFA SELECIONADA */}
      {rifaInfo && (
        <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/30 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  {rifaInfo.title}
                </h2>
                <span
                  className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full ${
                    rifaInfo.status === 'ATIVA'
                      ? 'bg-emerald-500 text-white'
                      : rifaInfo.status === 'FINALIZADA'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-500 text-white'
                  }`}
                >
                  {rifaInfo.status}
                </span>
                {rifaInfo.slug && (
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                    /r/{rifaInfo.slug}
                  </span>
                )}
              </div>
              {rifaInfo.description && (
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-2">
                  {rifaInfo.description}
                </p>
              )}
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="text-right">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400 block">
                  Valor por Bilhete
                </span>
                <span className="text-lg font-black text-emerald-600 dark:text-emerald-400">
                  {formatCurrency(rifaInfo.price)}
                </span>
              </div>
            </div>
          </div>

          {/* Cards de Métricas e Meta */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            <div className="p-3 rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-center">
              <span className="text-[10px] font-black uppercase text-slate-500 dark:text-slate-400 block">
                Total de Bilhetes
              </span>
              <span className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                {rifaInfo.totalNumbers}
              </span>
            </div>

            <div className="p-3 rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-center">
              <span className="text-[10px] font-black uppercase text-slate-500 dark:text-slate-400 block">
                Bilhetes Pagos
              </span>
              <span className="text-base sm:text-lg font-black text-emerald-600 dark:text-emerald-400">
                {rifaInfo.paidCount} ({rifaInfo.salesPercent}%)
              </span>
            </div>

            <div className="p-3 rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-center">
              <span className="text-[10px] font-black uppercase text-slate-500 dark:text-slate-400 block">
                Meta de Vendas
              </span>
              <span className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                {rifaInfo.minSalesPercent > 0 ? `${rifaInfo.minSalesPercent}%` : 'Sem Meta'}
              </span>
            </div>

            <div className="p-3 rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-center">
              <span className="text-[10px] font-black uppercase text-slate-500 dark:text-slate-400 block">
                Status do Sorteio
              </span>
              <span
                className={`text-xs font-black inline-flex items-center gap-1 ${
                  rifaInfo.canDraw
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {rifaInfo.canDraw ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Liberado</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>Bloqueado</span>
                  </>
                )}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* HEADER DA SALA DE SORTEIO */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <Trophy className="w-6 h-6 text-amber-500" />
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
              disabled={drawingAll || prizes.length === 0}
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

      {/* CARD DE REGRA DE PERCENTUAL MÍNIMO DE VENDAS */}
      {rifaInfo && rifaInfo.minSalesPercent > 0 && (
        <div
          className={`p-4 sm:p-5 rounded-2xl border transition-all ${
            rifaInfo.canDraw
              ? 'bg-emerald-500/10 border-emerald-500/30'
              : 'bg-amber-500/10 border-amber-500/30'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3">
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center font-black text-lg shadow-md shrink-0 ${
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
          <div className="mt-3 w-full bg-slate-200 dark:bg-slate-700 h-2.5 rounded-full overflow-hidden">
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

      {/* STATUS DOS CONTEMPLADOS */}
      <div className="p-4 sm:p-5 rounded-2xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center font-black text-base shadow-md shrink-0">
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
          <span className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            {totalDrawnCount === prizes.length && prizes.length > 0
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

      {/* GRID DOS PRÊMIOS DA RIFA */}
      {prizes.length === 0 && !loading && (
        <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-3">
          <Trophy className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto" />
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
            Nenhum prêmio configurado para esta rifa
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Selecione outra rifa no menu superior ou configure os prêmios na tela de criação de rifas.
          </p>
        </div>
      )}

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
                      onClick={() => handleOpenEditPrize(p)}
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
      {/* MODAL 1: EDITAR DADOS DA RIFA SELECIONADA                    */}
      {/* ============================================================ */}
      {isEditRifaModalOpen && rifaInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 max-w-xl w-full p-6 sm:p-8 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <Settings2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    Editar Informações da Rifa
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Atualize os dados e regras de negócio desta rifa
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsEditRifaModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRifa} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Título da Rifa <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editRifaTitle}
                  onChange={(e) => setEditRifaTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Descrição da Rifa
                </label>
                <textarea
                  rows={2}
                  value={editRifaDesc}
                  onChange={(e) => setEditRifaDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-medium"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    Preço por Bilhete (R$) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.50"
                    required
                    value={editRifaPrice}
                    onChange={(e) => setEditRifaPrice(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-medium"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    Meta de Vendas (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={editRifaMinSalesPercent}
                    onChange={(e) => setEditRifaMinSalesPercent(parseInt(e.target.value, 10) || 0)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-medium"
                  />
                  <span className="text-[10px] text-slate-400">0 = sem bloqueio</span>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    Status da Rifa <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={editRifaStatus}
                    onChange={(e) => setEditRifaStatus(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-medium"
                  >
                    <option value={RifaStatus.ATIVA}>ATIVA</option>
                    <option value={RifaStatus.FINALIZADA}>FINALIZADA</option>
                    <option value={RifaStatus.CANCELADA}>CANCELADA</option>
                  </select>
                </div>
              </div>

              {/* Informações de Pagamento PIX */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-3">
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-600 dark:text-slate-300 block">
                  Configurações de Pagamento PIX
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1 text-[10px]">
                      Tipo de Chave PIX <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={editRifaPixType}
                      onChange={(e) => setEditRifaPixType(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium"
                    >
                      <option value={PixKeyType.CPF}>CPF</option>
                      <option value={PixKeyType.CNPJ}>CNPJ</option>
                      <option value={PixKeyType.EMAIL}>E-mail</option>
                      <option value={PixKeyType.TELEFONE}>Telefone Celular</option>
                      <option value={PixKeyType.ALEATORIA}>Chave Aleatória</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1 text-[10px]">
                      Chave PIX <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={editRifaPixKey}
                      onChange={(e) => setEditRifaPixKey(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1 text-[10px]">
                      Nome do Titular da Conta
                    </label>
                    <input
                      type="text"
                      value={editRifaPixName}
                      onChange={(e) => setEditRifaPixName(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1 text-[10px]">
                      Cidade do Titular
                    </label>
                    <input
                      type="text"
                      value={editRifaPixCity}
                      onChange={(e) => setEditRifaPixCity(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditRifaModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingRifa}
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black flex items-center gap-1.5 shadow-md shadow-amber-500/20"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingRifa ? 'Salvando...' : 'Salvar Alterações da Rifa'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 2: CONFIRMAÇÃO DO SORTEIO DE TODOS OS PRÊMIOS          */}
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
                Deseja realizar o sorteio de <strong>TODOS OS {prizes.length} PRÊMIOS</strong> da rifa <strong>&quot;{rifaInfo?.title}&quot;</strong>, contemplando <strong>{prizes.length} nomes/números distintos</strong>?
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
      {/* MODAL 3: BLOQUEIO POR META MÍNIMA DE VENDAS NÃO ATINGIDA     */}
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
                Aguarde o recebimento e aprovação de novos bilhetes ou edite as informações da rifa no botão superior caso deseje ajustar a meta mínima.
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
      {/* MODAL 4: CONFIRMAÇÃO DE REINÍCIO DE SORTEIOS                 */}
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
                : 'Tem certeza que deseja REINICIAR O SORTEIO DE TODOS OS PRÊMIOS desta rifa? Todos os contemplados atuais serão desvinculados.'}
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
      {/* MODAL 5: FEEDBACK / MENSAGENS DO SISTEMA                     */}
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
      {/* MODAL 6: EDIÇÃO DO PRÊMIO                                    */}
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
                  value={editPrizeTitle}
                  onChange={(e) => setEditPrizeTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Descrição <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={editPrizeDesc}
                  onChange={(e) => setEditPrizeDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Valor Estimado (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={editPrizeValue}
                  onChange={(e) => setEditPrizeValue(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  URL da Imagem
                </label>
                <input
                  type="url"
                  value={editPrizeImage}
                  onChange={(e) => setEditPrizeImage(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-medium"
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

export default function SorteioAdminPage() {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center text-slate-500 dark:text-slate-400">
          <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm font-bold">Carregando Sala de Sorteio...</p>
        </div>
      }
    >
      <SorteioContent />
    </Suspense>
  );
}
