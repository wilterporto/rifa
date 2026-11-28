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
  Play,
  ShieldCheck,
} from 'lucide-react';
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

export default function SorteioAdminPage() {
  const [prizes, setPrizes] = useState<Prize[]>([]);
  const [loading, setLoading] = useState(true);
  const [drawingPosition, setDrawingPosition] = useState<number | null>(null);
  const [drawingAll, setDrawingAll] = useState(false);
  const [drawError, setDrawError] = useState<string | null>(null);
  const [editingPrize, setEditingPrize] = useState<Prize | null>(null);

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
      if (res.ok) setPrizes(json.prizes || []);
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

  const handleDrawPrize = async (prize: Prize) => {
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
        throw new Error(data.error || 'Erro ao sortear prêmio');
      }

      triggerConfetti();
      await fetchPrizes();
    } catch (err: any) {
      setDrawError(err.message || 'Erro no sorteio');
    } finally {
      setDrawingPosition(null);
    }
  };

  const handleDrawAll = async () => {
    if (!confirm('Deseja realizar o sorteio de TODOS OS 4 PRÊMIOS em sequência, contemplando 4 nomes distintos?')) return;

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
        throw new Error(data.error || 'Erro ao sortear prêmios');
      }

      triggerConfetti();
      setTimeout(triggerConfetti, 500);
      await fetchPrizes();
    } catch (err: any) {
      setDrawError(err.message || 'Erro no sorteio');
    } finally {
      setDrawingAll(false);
    }
  };

  const handleResetDraw = async (prizeId?: string) => {
    const msg = prizeId
      ? 'Deseja reiniciar o sorteio deste prêmio específico?'
      : 'Deseja REINICIAR O SORTEIO DE TODOS OS 4 PRÊMIOS?';
    if (!confirm(msg)) return;

    try {
      const res = await fetch('/api/admin/sorteio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'RESET', prizeId }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao reiniciar');
      await fetchPrizes();
    } catch (e: any) {
      alert(e.message || 'Erro ao reiniciar sorteio');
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
    } catch (e) {
      alert('Erro ao salvar prêmio');
    } finally {
      setSavingPrize(false);
    }
  };

  const totalDrawnCount = prizes.filter((p) => p.winnerTicketId).length;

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
              onClick={handleDrawAll}
              disabled={drawingAll}
              className="px-4 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 disabled:opacity-50 text-slate-950 font-black text-xs rounded-xl shadow-lg shadow-amber-500/20 transition-all flex items-center gap-1.5"
            >
              <Dice5 className="w-4 h-4" />
              <span>{drawingAll ? 'Sorteando...' : `Sortear Todos os ${prizes.length} Prêmios`}</span>
            </button>
          )}

          {totalDrawnCount > 0 && (
            <button
              onClick={() => handleResetDraw()}
              className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs rounded-xl border border-slate-200 dark:border-slate-700 transition-colors flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reiniciar Sorteios</span>
            </button>
          )}
        </div>
      </div>

      {/* Card de Status dos Contemplados */}
      <div className="p-4 sm:p-6 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center font-black text-lg shadow-md">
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

      {/* Grid dos 4 Prêmios */}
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
                        onClick={() => handleResetDraw(p.id)}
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
                  <div>
                    <h3 className="font-black text-lg text-slate-900 dark:text-white">
                      {p.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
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
                    <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-2">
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
                        <p className="text-base font-black text-slate-900 dark:text-white">
                          🏆 {p.winnerTicket?.displayName}
                        </p>
                        <p>
                          <strong>Ganhador(a):</strong> {p.winnerTicket?.buyerName}
                        </p>
                        <p>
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
                        <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin"></div>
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

      {/* Modal de Edição do Prêmio */}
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
