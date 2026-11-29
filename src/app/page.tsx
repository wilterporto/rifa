'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  Trophy,
  QrCode,
  Copy,
  CheckCircle2,
  Upload,
  AlertCircle,
  Search,
  Filter,
  Check,
  Phone,
  User,
  Mail,
  X,
  ShieldCheck,
  LogIn,
  Crown,
  ShoppingBag,
  Trash2,
  Download,
  FileCheck2,
  FileText,
  Printer,
  TrendingUp,
  Percent,
  Clock,
  Ticket,
} from 'lucide-react';
import ThemeToggle from '@/components/ThemeToggle';
import { formatCurrency } from '@/lib/utils';
import { compressImage } from '@/lib/image-compression';

interface Prize {
  id: string;
  position: number;
  title: string;
  description: string;
  value: number | null;
  imageUrl: string | null;
  winnerInfo?: {
    number: number;
    displayName: string;
    buyerName: string;
  } | null;
}

interface Bilhete {
  id: string;
  number: number;
  cityName: string;
  stateUf: string;
  displayName: string;
  status: 'DISPONIVEL' | 'RESERVADO' | 'PAGO' | 'CANCELADO';
  buyerName: string | null;
  winningPrizePosition?: number | null;
}

interface RifaData {
  id: string;
  title: string;
  description: string;
  price: number;
  totalNumbers: number;
  ticketType?: string;
  namingTheme?: string | null;
  totalPrizes?: number;
  minSalesPercent?: number;
  pixKey: string;
  pixType: string;
  pixName: string;
  pixCity: string;
  prizes: Prize[];
  bilhetes: Bilhete[];
}

export default function PublicRifaPage({ params }: { params?: { slug?: string } }) {
  const [data, setData] = useState<RifaData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filtros
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'DISPONIVEL' | 'RESERVADO' | 'PAGO' | 'PREMIADOS'>('ALL');

  // Seleção Múltipla de Cidades (Compra de mais de um nome com 1 único comprovante)
  const [selectedCityIds, setSelectedCityIds] = useState<string[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Formulário do Participante
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [wantEmailReceipt, setWantEmailReceipt] = useState(false);
  const [receiptBase64, setReceiptBase64] = useState<string | null>(null);
  const [receiptFileName, setReceiptFileName] = useState<string>('');
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
  const [compressingImage, setCompressingImage] = useState(false);
  const [compressionInfo, setCompressionInfo] = useState<{
    originalFormatted: string;
    compressedFormatted: string;
    reductionPercent: number;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successModal, setSuccessModal] = useState<string | null>(null);
  const [reservationSuccess, setReservationSuccess] = useState<{
    protocol: string;
    purchaseGroupId: string;
    receiptUrl: string;
    totalAmount: number;
    totalTickets: number;
    buyerName: string;
    emailReceiptRequested?: boolean;
    emailReceiptSent?: boolean;
    emailMessage?: string;
  } | null>(null);
  const [copiedPix, setCopiedPix] = useState(false);

  useEffect(() => {
    fetchRifa();
  }, [params?.slug]);

  const fetchRifa = async () => {
    try {
      setLoading(true);
      const url = params?.slug
        ? `/api/rifa/public?slug=${encodeURIComponent(params.slug)}`
        : '/api/rifa/public';
      const res = await fetch(url);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Falha ao carregar a rifa');
      setData(json.rifa);
    } catch (err: any) {
      setError(err.message || 'Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyPix = (key: string) => {
    navigator.clipboard.writeText(key);
    setCopiedPix(true);
    setTimeout(() => setCopiedPix(false), 3000);
  };

  // Alterna seleção de uma cidade
  const toggleSelectCity = (bilhete: Bilhete) => {
    if (bilhete.status !== 'DISPONIVEL') return;

    setSelectedCityIds((prev) => {
      if (prev.includes(bilhete.id)) {
        return prev.filter((id) => id !== bilhete.id);
      } else {
        return [...prev, bilhete.id];
      }
    });
  };

  const handleClearSelection = () => {
    setSelectedCityIds([]);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isImage = file.type.startsWith('image/');
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

    if (!isImage && !isPdf) {
      setSubmitError('Por favor, selecione um arquivo de imagem (JPG, PNG, WEBP) ou documento PDF.');
      return;
    }

    // Se for PDF: ler diretamente como DataURL e validar tamanho até 1MB
    if (isPdf) {
      if (file.size > 1 * 1024 * 1024) {
        setSubmitError('O arquivo PDF excede o limite máximo permitido de 1MB.');
        return;
      }

      setSubmitError(null);
      setCompressingImage(false);

      const reader = new FileReader();
      reader.onload = () => {
        const base64 = reader.result as string;
        setReceiptBase64(base64);
        setReceiptPreview(base64);
        setReceiptFileName(file.name);
        setCompressionInfo({
          originalFormatted: `${(file.size / 1024).toFixed(1)} KB`,
          compressedFormatted: `${(file.size / 1024).toFixed(1)} KB (PDF Oficial)`,
          reductionPercent: 0,
        });
      };
      reader.readAsDataURL(file);
      return;
    }

    // Se for imagem: compactação automática no cliente para evitar payload pesado
    try {
      setCompressingImage(true);
      setSubmitError(null);

      const result = await compressImage(file, 1280, 1280, 0.75);
      setReceiptBase64(result.base64);
      setReceiptPreview(result.base64);
      setReceiptFileName(result.fileName);
      setCompressionInfo({
        originalFormatted: result.originalFormatted,
        compressedFormatted: result.compressedFormatted,
        reductionPercent: result.reductionPercent,
      });
    } catch (err: any) {
      setSubmitError(err.message || 'Erro ao processar e compactar a imagem do comprovante.');
    } finally {
      setCompressingImage(false);
    }
  };

  const handleOpenReserveModal = () => {
    if (selectedCityIds.length === 0) return;
    setSubmitError(null);
    setIsModalOpen(true);
  };

  const handleCloseReserveModal = () => {
    setIsModalOpen(false);
    setSubmitError(null);
  };

  const handleSubmitReserve = async (e: React.FormEvent) => {
    e.preventDefault();

    if (selectedCityIds.length === 0) return;
    if (!buyerName.trim()) {
      setSubmitError('O Nome Completo é obrigatório.');
      return;
    }
    if (!buyerPhone.trim()) {
      setSubmitError('O Telefone / WhatsApp é obrigatório.');
      return;
    }
    if (wantEmailReceipt && !buyerEmail.trim()) {
      setSubmitError('O e-mail é obrigatório para envio do recibo digital.');
      return;
    }
    if (!receiptBase64) {
      setSubmitError('A imagem do comprovante de pagamento é obrigatória para marcar os nomes.');
      return;
    }

    try {
      setSubmitting(true);
      setSubmitError(null);

      const res = await fetch('/api/rifa/reservar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bilheteIds: selectedCityIds,
          buyerName,
          buyerPhone,
          buyerEmail,
          wantEmailReceipt,
          receiptBase64,
          receiptFileName,
        }),
      });

      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Falha ao processar reserva');

      setReservationSuccess({
        protocol: result.protocol || `GRP-${result.purchaseGroupId.substring(0, 8).toUpperCase()}`,
        purchaseGroupId: result.purchaseGroupId,
        receiptUrl: result.receiptUrl || `/recibo/${result.purchaseGroupId}`,
        totalAmount: result.totalAmount,
        totalTickets: result.totalTickets,
        buyerName,
        emailReceiptRequested: result.emailReceipt?.requested,
        emailReceiptSent: result.emailReceipt?.sent,
        emailMessage: result.emailReceipt?.message,
      });

      setSuccessModal(
        `Parabéns, ${buyerName}! As ${selectedCityIds.length} cidades escolhidas foram marcadas com sucesso com seu único comprovante anexado. O organizador validará seu pagamento de ${formatCurrency(result.totalAmount)}!`
      );
      setSelectedCityIds([]);
      setReceiptBase64(null);
      setReceiptPreview(null);
      setReceiptFileName('');
      setCompressionInfo(null);
      setIsModalOpen(false);
      await fetchRifa();
    } catch (err: any) {
      setSubmitError(err.message || 'Erro ao enviar comprovante');
    } finally {
      setSubmitting(false);
    }
  };

  // Filtragem dos 200 nomes
  const filteredBilhetes = (data?.bilhetes || []).filter((b) => {
    const matchesSearch =
      b.displayName.toLowerCase().includes(search.toLowerCase()) ||
      b.cityName.toLowerCase().includes(search.toLowerCase()) ||
      b.stateUf.toLowerCase().includes(search.toLowerCase()) ||
      b.number.toString().includes(search);

    let matchesStatus = true;
    if (statusFilter === 'PREMIADOS') {
      matchesStatus = Boolean(b.winningPrizePosition);
    } else if (statusFilter !== 'ALL') {
      matchesStatus = b.status === statusFilter;
    }

    return matchesSearch && matchesStatus;
  });

  const totalTickets = data?.totalNumbers || (data?.bilhetes || []).length || 200;
  const availableCount = (data?.bilhetes || []).filter((b) => b.status === 'DISPONIVEL').length;
  const reservedCount = (data?.bilhetes || []).filter((b) => b.status === 'RESERVADO').length;
  const paidCount = (data?.bilhetes || []).filter((b) => b.status === 'PAGO').length;
  const salesPercent = totalTickets > 0 ? Number(((paidCount / totalTickets) * 100).toFixed(1)) : 0;
  const remainingPercent = Number(Math.max(0, 100 - salesPercent).toFixed(1));
  const remainingTickets = Math.max(0, totalTickets - paidCount);
  const contemplatedPrizes = (data?.prizes || []).filter((p) => p.winnerInfo);

  // Cidades selecionadas no momento
  const selectedBilhetesList = (data?.bilhetes || []).filter((b) =>
    selectedCityIds.includes(b.id)
  );
  const totalPriceToPay = selectedCityIds.length * (data?.price || 20);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors pb-24">
      {/* Top Navbar */}
      <header className="sticky top-0 z-20 backdrop-blur-md bg-white/85 dark:bg-slate-900/85 border-b border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-400 flex items-center justify-center text-white shadow-md shadow-emerald-500/20">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="font-extrabold text-slate-900 dark:text-white text-base sm:text-lg tracking-tight leading-none">
                {data?.title || 'RifaCloud'}
              </div>
              <div className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">
                {data?.totalNumbers || 200} {data?.ticketType === 'NUMEROS' ? 'Números' : 'Nomes'} • {formatCurrency(data?.price || 20)} • {data?.prizes?.length || 4} Prêmios
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <ThemeToggle />
            <Link
              href="/login"
              className="flex items-center space-x-1.5 px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-lg transition-colors border border-slate-200 dark:border-slate-700"
            >
              <LogIn className="w-4 h-4 text-emerald-600" />
              <span>Painel Administrativo</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8 sm:space-y-10 pb-32 sm:pb-36">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="mt-4 text-slate-600 dark:text-slate-400 font-medium">Carregando rifa das 200 cidades...</p>
          </div>
        ) : error || !data ? (
          <div className="p-6 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-2xl text-center">
            <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-2" />
            <h3 className="text-lg font-bold text-red-700 dark:text-red-400">Erro ao carregar a Rifa</h3>
            <p className="text-sm text-red-600 dark:text-red-300 mt-1">{error}</p>
          </div>
        ) : (
          <>
            {/* Banner de Celebração se houver contemplados */}
            {contemplatedPrizes.length > 0 && (
              <div className="p-4 sm:p-6 rounded-3xl bg-gradient-to-r from-amber-500/20 via-emerald-500/10 to-teal-500/20 border border-amber-500/40 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4 animate-in fade-in">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center shadow-md shrink-0">
                    <Crown className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                      <span>Resultado do Sorteio: {contemplatedPrizes.length} de {data.prizes.length} Já Contemplados!</span>
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      Confira os {data.prizes.length} prêmios e os contemplados destacados em dourado abaixo.
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setStatusFilter('PREMIADOS')}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs shadow-md transition-all whitespace-nowrap"
                >
                  Ver Cidades Contempladas
                </button>
              </div>
            )}

            {/* Hero Banner */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-700 via-teal-800 to-slate-900 text-white p-6 sm:p-10 shadow-2xl">
              <div className="relative z-10 max-w-3xl space-y-4">
                <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-xs sm:text-sm font-medium text-emerald-200">
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  Rifa das 200 Cidades Mais Curiosas do Brasil
                </div>

                <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight">
                  {data.title}
                </h1>

                <p className="text-sm sm:text-base text-emerald-100 leading-relaxed max-w-2xl">
                  Escolha uma ou mais cidades inusitadas (como <strong>Quebrangulo - AL</strong>, <strong>Jacaré dos Homens - AL</strong> ou <strong>Marimbondo - AL</strong>), envie um único comprovante PIX e concorra a 4 prêmios incríveis!
                </p>

                <div className="pt-2 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3 max-w-4xl">
                  <div className="px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 min-w-0 overflow-hidden">
                    <span className="text-[10px] sm:text-[11px] uppercase tracking-wider text-emerald-300 font-bold block truncate">
                      Valor por Nome
                    </span>
                    <span className="text-lg sm:text-xl font-black text-white block truncate">
                      {formatCurrency(data.price)}
                    </span>
                  </div>

                  <div className="px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 min-w-0 overflow-hidden">
                    <span className="text-[10px] sm:text-[11px] uppercase tracking-wider text-emerald-300 font-bold block truncate">
                      Total
                    </span>
                    <span className="text-lg sm:text-xl font-black text-white block truncate">
                      {totalTickets} {data.ticketType === 'NUMEROS' ? 'Nºs' : 'Nomes'}
                    </span>
                  </div>

                  <div className="px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 min-w-0 overflow-hidden">
                    <span className="text-[10px] sm:text-[11px] uppercase tracking-wider text-emerald-300 font-bold block truncate">
                      Prêmios
                    </span>
                    <span className="text-lg sm:text-xl font-black text-amber-300 block truncate">
                      {data.prizes.length} Contemplados
                    </span>
                  </div>

                  <div className="px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-2xl bg-emerald-500/20 backdrop-blur-md border border-emerald-400/30 min-w-0 overflow-hidden">
                    <span className="text-[10px] sm:text-[11px] uppercase tracking-wider text-emerald-200 font-bold block truncate flex items-center gap-1">
                      <Ticket className="w-3 h-3 text-emerald-300 shrink-0" /> Bilhetes Vendidos
                    </span>
                    <span className="text-lg sm:text-xl font-black text-white block truncate">
                      {paidCount} de {totalTickets}
                    </span>
                  </div>

                  <div className="px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-2xl bg-teal-500/20 backdrop-blur-md border border-teal-400/30 min-w-0 overflow-hidden">
                    <span className="text-[10px] sm:text-[11px] uppercase tracking-wider text-teal-200 font-bold block truncate flex items-center gap-1">
                      <TrendingUp className="w-3 h-3 text-teal-300 shrink-0" /> % Vendas
                    </span>
                    <span className="text-lg sm:text-xl font-black text-emerald-300 block truncate">
                      {salesPercent}%
                    </span>
                  </div>

                  <div className="px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-2xl bg-amber-500/20 backdrop-blur-md border border-amber-400/30 min-w-0 overflow-hidden">
                    <span className="text-[10px] sm:text-[11px] uppercase tracking-wider text-amber-200 font-bold block truncate flex items-center gap-1">
                      <Clock className="w-3 h-3 text-amber-300 shrink-0" /> % Faltante
                    </span>
                    <span className="text-lg sm:text-xl font-black text-amber-300 block truncate">
                      {remainingPercent}%
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Os 4 Prêmios com Destaque para os Nomes Contemplados */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                    <Trophy className="w-6 h-6 text-amber-500" />
                    Conheça os {data.prizes.length} Prêmios
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                    Serão {data.prizes.length} contemplados, garantindo ganhadores distintos sem repetição!
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                {data.prizes.map((prize) => {
                  const isContemplated = Boolean(prize.winnerInfo);

                  return (
                    <div
                      key={prize.id}
                      className={`group rounded-2xl border overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between ${
                        isContemplated
                          ? 'bg-amber-500/5 border-amber-500/50 ring-2 ring-amber-500/30'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div>
                        <div className="h-40 w-full relative bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          {prize.imageUrl ? (
                            <img
                              src={prize.imageUrl}
                              alt={prize.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-400">
                              <Trophy className="w-12 h-12" />
                            </div>
                          )}
                          <div className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 font-black text-xs shadow-md">
                            {prize.position}º Prêmio
                          </div>

                          {isContemplated && (
                            <div className="absolute top-3 right-3 px-2 py-0.5 rounded-md bg-emerald-600 text-white font-extrabold text-[10px] shadow-md flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Sorteado</span>
                            </div>
                          )}
                        </div>

                        <div className="p-4 space-y-2 min-w-0">
                          <h3 className="font-bold text-slate-900 dark:text-white text-base leading-snug break-words">
                            {prize.title}
                          </h3>
                          <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 break-words">
                            {prize.description}
                          </p>

                          {prize.value && (
                            <div className="pt-2 text-xs font-extrabold text-emerald-600 dark:text-emerald-400 truncate">
                              Valor Estimado: {formatCurrency(prize.value)}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Exibição do Nome Contemplado */}
                      <div className="p-4 pt-0 min-w-0">
                        {isContemplated && prize.winnerInfo ? (
                          <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/30 text-xs space-y-1 min-w-0 overflow-hidden">
                            <span className="text-[10px] uppercase font-black tracking-wider text-amber-700 dark:text-amber-400 block truncate">
                              🎉 Nome Contemplado:
                            </span>
                            <div className="font-black text-slate-900 dark:text-white text-sm truncate" title={`${prize.winnerInfo.displayName} (#${prize.winnerInfo.number})`}>
                              {prize.winnerInfo.displayName} (#{prize.winnerInfo.number})
                            </div>
                            <div className="text-[11px] text-slate-600 dark:text-slate-400 font-medium truncate" title={`Ganhador: ${prize.winnerInfo.buyerName}`}>
                              Ganhador: {prize.winnerInfo.buyerName}
                            </div>
                          </div>
                        ) : (
                          <div className="text-[11px] text-slate-400 italic truncate">
                            Aguardando sorteio do {prize.position}º prêmio
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Seção de Pagamento PIX e Instruções */}
            <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-center">
                <div className="lg:col-span-2 space-y-4">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold uppercase tracking-wide">
                    <QrCode className="w-4 h-4" /> Pagamento Instantâneo PIX
                  </div>

                  <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                    Como comprar mais de um nome com 1 único comprovante
                  </h3>

                  <ol className="space-y-3 text-sm text-slate-700 dark:text-slate-300 list-decimal list-inside font-medium">
                    <li>
                      Clique em <strong>uma ou mais cidades disponíveis</strong> na lista abaixo para selecioná-las.
                    </li>
                    <li>
                      Faça o PIX do valor total no aplicativo do seu banco (ex.: 2 cidades = R$ 40,00, 3 cidades = R$ 60,00) e salve a foto do comprovante.
                    </li>
                    <li>
                      Clique na barra verde que surge na tela para <strong>anexar o comprovante</strong> e confirmar sua compra de uma só vez!
                    </li>
                    <li>
                      <span className="text-red-500 font-bold">Importante:</span> O seu único comprovante ficará associado a todos os nomes que você escolheu.
                    </li>
                  </ol>

                  {/* Chave PIX Card */}
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <span className="text-xs text-slate-500 dark:text-slate-400 font-bold block">
                        Chave PIX ({data.pixType}):
                      </span>
                      <span className="font-mono text-base font-bold text-slate-900 dark:text-white break-all">
                        {data.pixKey}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400 block mt-0.5">
                        Beneficiário: {data.pixName} • {data.pixCity}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCopyPix(data.pixKey)}
                      className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-all whitespace-nowrap"
                    >
                      {copiedPix ? (
                        <>
                          <Check className="w-4 h-4" /> Chave Copiada!
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" /> Copiar Chave PIX
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Resumo do Status da Rifa e Métricas de Vendas */}
                <div className="bg-slate-50 dark:bg-slate-800/40 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-700/60 flex flex-col justify-center space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                      Status da Rifa ({totalTickets} {data.ticketType === 'NUMEROS' ? 'Números' : 'Nomes'})
                    </h4>
                    <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
                      {salesPercent}% Vendido
                    </span>
                  </div>

                  {/* Painel de Métricas: Vendidos, % Vendas e % Faltante */}
                  <div className="grid grid-cols-2 gap-2 pt-1 pb-1">
                    <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
                      <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                        Bilhetes Vendidos
                      </span>
                      <div className="text-base font-black text-slate-900 dark:text-white mt-0.5">
                        {paidCount} <span className="text-xs font-normal text-slate-400">/ {totalTickets}</span>
                      </div>
                      <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                        {salesPercent}% de vendas
                      </span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
                      <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                        Percentual Faltante
                      </span>
                      <div className="text-base font-black text-amber-500 mt-0.5">
                        {remainingPercent}%
                      </div>
                      <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                        {remainingTickets} restantes
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-semibold">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> Disponíveis:
                      </span>
                      <span className="font-black text-slate-900 dark:text-white">{availableCount}</span>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2 text-amber-500 font-semibold">
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span> Aguardando Confirmação:
                      </span>
                      <span className="font-black text-slate-900 dark:text-white">{reservedCount}</span>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300 font-semibold">
                        <span className="w-2.5 h-2.5 rounded-full bg-slate-500"></span> Pagos & Confirmados:
                      </span>
                      <span className="font-black text-slate-900 dark:text-white">{paidCount}</span>
                    </div>

                    {contemplatedPrizes.length > 0 && (
                      <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200 dark:border-slate-700">
                        <span className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-black">
                          <Crown className="w-3.5 h-3.5 text-amber-500" /> Contemplados:
                        </span>
                        <span className="font-black text-amber-600 dark:text-amber-400">
                          {contemplatedPrizes.length} de {data.prizes.length}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Barra de Progresso Segmentada (Vendas vs Faltante) */}
                  <div className="space-y-1 pt-1">
                    <div className="w-full bg-slate-200 dark:bg-slate-700 h-3 rounded-full overflow-hidden flex">
                      <div
                        className="bg-emerald-500 h-full transition-all duration-500"
                        style={{ width: `${salesPercent}%` }}
                        title={`${salesPercent}% vendidos`}
                      ></div>
                      <div
                        className="bg-amber-400/60 h-full transition-all duration-500"
                        style={{ width: `${remainingPercent}%` }}
                        title={`${remainingPercent}% faltante`}
                      ></div>
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold">{salesPercent}% vendidos</span>
                      <span className="text-amber-600 dark:text-amber-400 font-bold">{remainingPercent}% faltante</span>
                    </div>
                  </div>

                  {Boolean(data.minSalesPercent && data.minSalesPercent > 0) && (
                    <div className="pt-2 border-t border-slate-200 dark:border-slate-700 text-xs space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-600 dark:text-slate-400 font-semibold flex items-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5 text-amber-500" /> Meta para Sorteio:
                        </span>
                        <span
                          className={`font-black ${
                            salesPercent >= (data.minSalesPercent || 0)
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {data.minSalesPercent}%{' '}
                          {salesPercent >= (data.minSalesPercent || 0)
                            ? '🎉 Atingida!'
                            : `(Atual: ${salesPercent}%)`}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* Grade dos 200 Nomes (Cidades Curiosas - UF) */}
            <section className="space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                    <Sparkles className="w-6 h-6 text-emerald-500" />
                    Escolha suas Cidades (200 Nomes Curiosos)
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                    Você pode selecionar <strong>quantas cidades quiser</strong> e enviar apenas 1 comprovante de pagamento!
                  </p>
                </div>

                {/* Filtros e Busca */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Buscar por cidade ou UF..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="pl-9 pr-4 py-2 text-xs sm:text-sm rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all w-full sm:w-64"
                    />
                  </div>

                  <div className="flex items-center gap-1 bg-white dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800 text-xs overflow-x-auto">
                    <button
                      onClick={() => setStatusFilter('ALL')}
                      className={`px-2.5 py-1.5 rounded-lg font-bold transition-all whitespace-nowrap ${
                        statusFilter === 'ALL'
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                      }`}
                    >
                      Todas ({data.bilhetes.length})
                    </button>
                    <button
                      onClick={() => setStatusFilter('DISPONIVEL')}
                      className={`px-2.5 py-1.5 rounded-lg font-bold transition-all whitespace-nowrap ${
                        statusFilter === 'DISPONIVEL'
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                      }`}
                    >
                      Disponíveis ({availableCount})
                    </button>
                    <button
                      onClick={() => setStatusFilter('RESERVADO')}
                      className={`px-2.5 py-1.5 rounded-lg font-bold transition-all whitespace-nowrap ${
                        statusFilter === 'RESERVADO'
                          ? 'bg-amber-500 text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                      }`}
                    >
                      Aguardando ({reservedCount})
                    </button>
                    <button
                      onClick={() => setStatusFilter('PAGO')}
                      className={`px-2.5 py-1.5 rounded-lg font-bold transition-all whitespace-nowrap ${
                        statusFilter === 'PAGO'
                          ? 'bg-slate-700 text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                      }`}
                    >
                      Pagas ({paidCount})
                    </button>
                    {contemplatedPrizes.length > 0 && (
                      <button
                        onClick={() => setStatusFilter('PREMIADOS')}
                        className={`px-2.5 py-1.5 rounded-lg font-bold transition-all whitespace-nowrap flex items-center gap-1 ${
                          statusFilter === 'PREMIADOS'
                            ? 'bg-amber-500 text-slate-950 shadow-sm'
                            : 'text-amber-600 dark:text-amber-400 hover:text-amber-500'
                        }`}
                      >
                        <Crown className="w-3 h-3" />
                        <span>Contempladas ({contemplatedPrizes.length})</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Grid dos 200 Nomes */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                {filteredBilhetes.map((bilhete) => {
                  const isDisponivel = bilhete.status === 'DISPONIVEL';
                  const isReservado = bilhete.status === 'RESERVADO';
                  const isPago = bilhete.status === 'PAGO';
                  const isContemplado = Boolean(bilhete.winningPrizePosition);
                  const isSelected = selectedCityIds.includes(bilhete.id);

                  return (
                    <button
                      key={bilhete.id}
                      onClick={() => toggleSelectCity(bilhete)}
                      disabled={!isDisponivel}
                      className={`relative p-2.5 sm:p-3 rounded-xl border text-left transition-all flex flex-col justify-between min-h-[5.5rem] sm:min-h-[6.5rem] h-auto overflow-hidden group min-w-0 ${
                        isContemplado
                          ? 'bg-amber-500/10 border-amber-500 shadow-md shadow-amber-500/20 ring-2 ring-amber-500/30'
                          : isSelected
                          ? 'bg-emerald-500/10 border-emerald-500 shadow-lg shadow-emerald-500/20 ring-2 ring-emerald-500 scale-[1.02]'
                          : isDisponivel
                          ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-emerald-500 hover:shadow-md cursor-pointer'
                          : isReservado
                          ? 'bg-amber-50/60 dark:bg-amber-950/20 border-amber-300 dark:border-amber-800/60 cursor-not-allowed opacity-90'
                          : 'bg-slate-100 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 cursor-not-allowed opacity-75'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 w-full min-w-0">
                        <span className="text-[11px] sm:text-xs font-mono font-bold text-slate-400 group-hover:text-emerald-500 transition-colors shrink-0">
                          #{bilhete.number}
                        </span>

                        {isContemplado ? (
                          <span className="text-[10px] px-1.5 sm:px-2 py-0.5 rounded-md bg-amber-500 text-slate-950 font-black shadow-sm flex items-center gap-1 shrink-0 max-w-[75%] truncate">
                            <Crown className="w-3 h-3 shrink-0" />
                            <span className="truncate">{bilhete.winningPrizePosition}º Prêmio</span>
                          </span>
                        ) : isSelected ? (
                          <span className="text-[10px] px-1.5 sm:px-2 py-0.5 rounded-md bg-emerald-600 text-white font-black flex items-center gap-1 shrink-0">
                            <Check className="w-3 h-3 shrink-0" /> <span className="truncate">Selecionada</span>
                          </span>
                        ) : (
                          <>
                            {isDisponivel && (
                              <span className="text-[10px] px-1.5 sm:px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold shrink-0 truncate">
                                Disponível
                              </span>
                            )}
                            {isReservado && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-amber-500/20 text-amber-600 dark:text-amber-400 font-bold shrink-0 truncate">
                                Aguardando
                              </span>
                            )}
                            {isPago && (
                              <span className="text-[10px] px-1.5 sm:px-2 py-0.5 rounded-md bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold shrink-0 truncate">
                                Pago
                              </span>
                            )}
                          </>
                        )}
                      </div>

                      <div className="w-full min-w-0 mt-1.5">
                        {/* Nome da Cidade seguida do UF */}
                        <div
                          className={`font-black text-xs sm:text-sm truncate w-full min-w-0 block ${
                            isContemplado
                              ? 'text-amber-600 dark:text-amber-300'
                              : isSelected
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400'
                          }`}
                          title={bilhete.displayName}
                        >
                          {bilhete.displayName}
                        </div>

                        {bilhete.buyerName && (
                          <div
                            className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 truncate w-full min-w-0 block mt-0.5"
                            title={bilhete.buyerName}
                          >
                            {isContemplado ? '🏆 ' : 'Por: '}
                            {bilhete.buyerName}
                          </div>
                        )}
                        {isDisponivel && (
                          <div className="text-[10px] sm:text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold truncate w-full min-w-0 block mt-0.5">
                            {isSelected ? '✓ Selecionada' : '+ Escolher'}
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {filteredBilhetes.length === 0 && (
                <div className="py-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
                  <AlertCircle className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    Nenhuma cidade encontrada com os filtros selecionados.
                  </p>
                </div>
              )}
            </section>
          </>
        )}
      </main>

      {/* Barra Flutuante de Seleção Múltipla */}
      {selectedCityIds.length > 0 && (
        <div className="fixed bottom-3 sm:bottom-4 inset-x-3 sm:inset-x-4 max-w-4xl mx-auto z-40 animate-in slide-in-from-bottom-5 duration-200">
          <div className="bg-slate-900 text-white p-3 sm:p-4 rounded-2xl shadow-2xl border border-slate-700 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center font-black text-white shrink-0">
                {selectedCityIds.length}
              </div>
              <div>
                <div className="font-bold text-sm">
                  {selectedCityIds.length} {selectedCityIds.length === 1 ? 'cidade selecionada' : 'cidades selecionadas'}
                </div>
                <div className="text-xs text-emerald-400 font-semibold">
                  Valor Total: {formatCurrency(totalPriceToPay)} (1 único comprovante)
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={handleClearSelection}
                className="px-3 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white transition-colors flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Limpar</span>
              </button>

              <button
                type="button"
                onClick={handleOpenReserveModal}
                className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/20 transition-all flex items-center gap-2"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Anexar Comprovante ({formatCurrency(totalPriceToPay)})</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Reserva com Envio de 1 Comprovante para Múltiplos Nomes */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3.5 sm:p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 max-w-lg w-full p-5 sm:p-8 shadow-2xl space-y-4 sm:space-y-5 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-emerald-500" />
                  Confirmar Escolha ({selectedCityIds.length} Cidades)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  1 único comprovante de pagamento associado a todos os seus nomes.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCloseReserveModal}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Cidades Selecionadas e Valor Total */}
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase font-bold text-emerald-600 dark:text-emerald-400">
                  Cidades Escolhidas ({selectedCityIds.length})
                </span>
                <span className="text-base font-black text-emerald-600 dark:text-emerald-400">
                  Total: {formatCurrency(totalPriceToPay)}
                </span>
              </div>

              {/* Badges das Cidades */}
              <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto pr-1">
                {selectedBilhetesList.map((b) => (
                  <span
                    key={b.id}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-emerald-300 dark:border-emerald-700 text-xs font-bold text-slate-800 dark:text-slate-200 shadow-sm"
                  >
                    <span>#{b.number} {b.displayName}</span>
                  </span>
                ))}
              </div>
            </div>

            {submitError && (
              <div className="p-3.5 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 rounded-xl text-xs text-red-600 dark:text-red-400 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            {/* Formulário com Campos Obrigatórios marcados com 1 único asterisco vermelho */}
            <form onSubmit={handleSubmitReserve} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Nome Completo <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    placeholder="Ex: João da Silva"
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Telefone / WhatsApp <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    required
                    placeholder="(00) 90000-0000"
                    value={buyerPhone}
                    onChange={(e) => setBuyerPhone(e.target.value)}
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              {/* Opção de Receber Recibo por E-mail */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={wantEmailReceipt}
                    onChange={(e) => setWantEmailReceipt(e.target.checked)}
                    className="w-4 h-4 mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300 dark:border-slate-700"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                      Deseja receber o recibo oficial da reserva por e-mail?
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                      Ao marcar esta opção, o preenchimento do e-mail abaixo torna-se obrigatório.
                    </span>
                  </div>
                </label>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  {wantEmailReceipt ? (
                    <>
                      E-mail para Recebimento do Recibo <span className="text-red-500">*</span>
                    </>
                  ) : (
                    'E-mail (Opcional)'
                  )}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required={wantEmailReceipt}
                    placeholder={wantEmailReceipt ? 'seu-email@exemplo.com (Obrigatório)' : 'joao@exemplo.com (Opcional)'}
                    value={buyerEmail}
                    onChange={(e) => setBuyerEmail(e.target.value)}
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              {/* Upload do Único Comprovante de Pagamento (ESTRITAMENTE OBRIGATÓRIO) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Comprovante de Pagamento do PIX ({formatCurrency(totalPriceToPay)}) <span className="text-red-500">*</span>
                </label>

                <div className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-emerald-500 rounded-2xl p-4 text-center transition-colors">
                  {compressingImage ? (
                    <div className="py-8 flex flex-col items-center justify-center space-y-2">
                      <div className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                      <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                        Otimizando e compactando imagem do comprovante...
                      </span>
                    </div>
                  ) : receiptPreview ? (
                    <div className="space-y-3">
                      <div className="relative h-44 w-full rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex flex-col items-center justify-center p-4">
                        {receiptPreview.startsWith('data:application/pdf') || receiptFileName.toLowerCase().endsWith('.pdf') ? (
                          <div className="flex flex-col items-center justify-center text-center space-y-2">
                            <div className="w-14 h-14 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shadow-inner">
                              <FileText className="w-8 h-8" />
                            </div>
                            <span className="font-bold text-xs text-slate-800 dark:text-slate-200 truncate max-w-xs block">
                              {receiptFileName}
                            </span>
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                              Documento PDF Oficial Anexado
                            </span>
                          </div>
                        ) : (
                          <img
                            src={receiptPreview}
                            alt="Comprovante de pagamento"
                            className="w-full h-full object-contain"
                          />
                        )}
                      </div>

                      {compressionInfo && (
                        <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-700 dark:text-emerald-300 font-bold flex items-center justify-between">
                          <span className="flex items-center gap-1">
                            <Sparkles className="w-3.5 h-3.5 text-emerald-500" />{' '}
                            {compressionInfo.reductionPercent > 0 ? 'Compactação concluída:' : 'Arquivo validado:'}
                          </span>
                          <span>
                            {compressionInfo.reductionPercent > 0
                              ? `${compressionInfo.originalFormatted} → ${compressionInfo.compressedFormatted} (-${compressionInfo.reductionPercent}%)`
                              : compressionInfo.compressedFormatted}
                          </span>
                        </div>
                      )}

                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                        <span className="truncate max-w-[200px]">{receiptFileName}</span>
                        <label className="text-emerald-600 dark:text-emerald-400 font-bold cursor-pointer hover:underline">
                          Alterar arquivo
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,application/pdf"
                            onChange={handleFileChange}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center cursor-pointer py-4">
                      <Upload className="w-8 h-8 text-emerald-500 mb-2" />
                      <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
                        Clique para anexar o comprovante de {formatCurrency(totalPriceToPay)}
                      </span>
                      <span className="text-xs text-slate-400 mt-1">
                        Formatos aceitos: JPG, PNG, WEBP (até 5MB) ou PDF (até 1MB)
                      </span>
                      <input
                        type="file"
                        required
                        accept="image/jpeg,image/png,image/webp,application/pdf"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
                <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1 font-medium">
                  * Este único comprovante ficará associado a todos os {selectedCityIds.length} nomes selecionados.
                </p>
              </div>

              {/* Botões de Ação */}
              <div className="pt-2 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={handleCloseReserveModal}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  disabled={submitting || !receiptBase64}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-bold shadow-lg shadow-emerald-600/30 transition-all flex items-center gap-2"
                >
                  {submitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Enviando...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Confirmar e Marcar {selectedCityIds.length} Cidades</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Sucesso com Download do Comprovante de Transparência */}
      {successModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 max-w-lg w-full p-6 sm:p-8 text-center space-y-4 shadow-2xl">
            <div className="w-14 h-14 bg-emerald-500/10 text-emerald-500 rounded-full flex items-center justify-center mx-auto ring-8 ring-emerald-500/10">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div>
              <span className="text-[10px] uppercase font-bold tracking-wider px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300">
                Reserva Registrada com Sucesso
              </span>
              <h3 className="text-xl font-black text-slate-900 dark:text-white mt-2">
                Parabéns, {reservationSuccess?.buyerName || buyerName}!
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                Seus nomes foram marcados e seu comprovante compactado foi anexado para validação.
              </p>
            </div>

            {reservationSuccess && (
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-left text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Protocolo Oficial:</span>
                  <span className="font-mono font-black text-slate-900 dark:text-white">
                    #{reservationSuccess.protocol}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Valor Total:</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(reservationSuccess.totalAmount)} ({reservationSuccess.totalTickets} nomes)
                  </span>
                </div>
                {reservationSuccess.emailReceiptRequested && (
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>
                      {reservationSuccess.emailReceiptSent
                        ? 'Recibo oficial enviado com sucesso para o seu e-mail!'
                        : reservationSuccess.emailMessage || 'Recibo pronto para download imediato abaixo.'}
                    </span>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-2 pt-2">
              {reservationSuccess?.receiptUrl && (
                <Link
                  href={reservationSuccess.receiptUrl}
                  target="_blank"
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl shadow-lg shadow-emerald-600/20 transition-all flex items-center justify-center gap-2 text-sm"
                >
                  <Download className="w-4 h-4" />
                  <span>Baixar / Visualizar Comprovante Oficial</span>
                </Link>
              )}

              <button
                type="button"
                onClick={() => {
                  setSuccessModal(null);
                  setReservationSuccess(null);
                }}
                className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs rounded-xl transition-colors"
              >
                Concluir e Voltar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
