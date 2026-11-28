'use client';

import React, { useState, useEffect } from 'react';
import {
  Download,
  Printer,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  Clock,
  User,
  Phone,
  Mail,
  QrCode,
  ArrowLeft,
  FileCheck2,
  Lock,
  Copy,
  Check,
  FileText,
  ExternalLink,
} from 'lucide-react';
import Link from 'next/link';
import { formatCurrency, formatDateTime } from '@/lib/utils';

export default function ReciboPublicPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedHash, setCopiedHash] = useState(false);

  useEffect(() => {
    fetch(`/api/rifa/recibo/${params.id}`)
      .then((res) => {
        if (!res.ok) throw new Error('Comprovante não encontrado ou expirado.');
        return res.json();
      })
      .then((json) => {
        if (json.success && json.receipt) {
          setData(json.receipt);
        } else {
          setError(json.error || 'Não foi possível carregar o recibo.');
        }
      })
      .catch((err) => setError(err.message || 'Erro ao carregar recibo.'))
      .finally(() => setLoading(false));
  }, [params.id]);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadHtml = () => {
    if (!data) return;
    const element = document.getElementById('comprovante-oficial-content');
    if (!element) return;

    const htmlContent = `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>Comprovante Oficial - ${data.rifaTitle} - ${data.protocol}</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    @media print {
      body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .no-print { display: none !important; }
    }
  </style>
</head>
<body class="bg-slate-50 p-6 text-slate-900 font-sans">
  <div class="max-w-3xl mx-auto">
    ${element.innerHTML}
  </div>
</body>
</html>
    `;

    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `comprovante_rifa_${data.protocol}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCopyHash = () => {
    if (!data?.authenticityHash) return;
    navigator.clipboard.writeText(data.authenticityHash);
    setCopiedHash(true);
    setTimeout(() => setCopiedHash(false), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-4">
        <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-slate-600 dark:text-slate-400 font-medium text-sm">
          Carregando comprovante oficial de reserva...
        </p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 text-center shadow-lg space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/20 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-black text-slate-900 dark:text-white">
            Comprovante Não Encontrado
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {error || 'O identificador de comprovante informado é inválido ou não existe.'}
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Voltar para a Rifa
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 py-8 px-4 sm:px-6 lg:px-8">
      {/* Barra de Ações Superior (Não aparece na impressão) */}
      <div className="max-w-3xl mx-auto mb-6 flex flex-col sm:flex-row items-center justify-between gap-4 no-print">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Voltar para a Página da Rifa
        </Link>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handlePrint}
            className="px-4 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs shadow-sm hover:bg-slate-50 dark:hover:bg-slate-700 transition-all flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4 text-slate-500" />
            <span>Imprimir / Salvar PDF</span>
          </button>

          <button
            onClick={handleDownloadHtml}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-lg shadow-emerald-600/20 transition-all flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            <span>Baixar Recibo Oficial</span>
          </button>
        </div>
      </div>

      {/* Documento do Comprovante (Área de Impressão e Download) */}
      <div
        id="comprovante-oficial-content"
        className="max-w-3xl mx-auto bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden print:shadow-none print:border-none print:m-0 print:p-0 print:max-w-none"
      >
        {/* Cabeçalho do Recibo */}
        <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 text-white p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-sm text-xs font-extrabold uppercase tracking-wider mb-2">
                <ShieldCheck className="w-4 h-4 text-emerald-200" />
                Comprovante Oficial de Reserva
              </div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
                {data.rifaTitle}
              </h1>
              <p className="text-xs sm:text-sm text-emerald-100 mt-1">
                Garantia de integridade e transparência para o sorteio oficial
              </p>
            </div>

            <div className="sm:text-right shrink-0">
              <span className="text-[11px] uppercase tracking-wider text-emerald-200 block font-bold">
                Protocolo da Reserva
              </span>
              <span className="text-xl sm:text-2xl font-mono font-black text-white">
                #{data.protocol}
              </span>
              <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-400 text-slate-950">
                {data.status === 'PAGO' ? 'Status: Pago e Confirmado' : 'Status: Aguardando Validação'}
              </span>
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          {/* Seção 1: Dados do Participante e Registro */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                Dados do Participante
              </span>
              <div className="text-xs space-y-1 text-slate-800 dark:text-slate-200">
                <p className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                  <User className="w-4 h-4 text-emerald-500 shrink-0" />
                  {data.buyerName}
                </p>
                <p className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  {data.buyerPhone}
                </p>
                {data.buyerEmail && (
                  <p className="flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    {data.buyerEmail}
                  </p>
                )}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                Data, Hora e Valores
              </span>
              <div className="text-xs space-y-1 text-slate-800 dark:text-slate-200">
                <p className="flex items-center gap-1.5 font-medium">
                  <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  {formatDateTime(data.reservedAt)}
                </p>
                <p className="flex items-center gap-1.5">
                  <FileCheck2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  Quantidade: <strong>{data.totalTickets} bilhete(s)</strong>
                </p>
                <p className="text-sm font-black text-emerald-600 dark:text-emerald-400 pt-0.5">
                  Valor Total: {formatCurrency(data.totalPaid)}
                </p>
              </div>
            </div>
          </div>

          {/* Seção 2: Bilhetes / Opções Escolhidas */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Opções Escolhidas pelo Comprador ({data.totalTickets})
              </h3>
              <span className="text-xs text-slate-500">
                {formatCurrency(data.ticketPrice)} cada
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {data.tickets.map((t: any) => (
                <div
                  key={t.id}
                  className="p-3 rounded-xl border border-emerald-500/30 bg-emerald-50/50 dark:bg-emerald-950/20 flex items-center justify-between gap-2"
                >
                  <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
                    #{t.number}
                  </span>
                  <span className="font-black text-xs text-slate-900 dark:text-white truncate" title={t.displayName}>
                    {t.displayName}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Seção 3: Imagem do Comprovante PIX Anexado */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <FileCheck2 className="w-4 h-4 text-emerald-500" />
              Comprovante de Pagamento Anexado pelo Participante
            </h3>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 flex flex-col md:flex-row items-center gap-4">
              <div className="relative max-w-xs w-full max-h-64 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-sm shrink-0 flex items-center justify-center p-2">
                {data.receiptUrl ? (
                  data.receiptMimeType === 'application/pdf' || data.receiptUrl.startsWith('data:application/pdf') || (data.receiptFileName && data.receiptFileName.toLowerCase().endsWith('.pdf')) ? (
                    <div className="p-4 flex flex-col items-center justify-center text-center space-y-2.5">
                      <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shadow-inner">
                        <FileText className="w-7 h-7" />
                      </div>
                      <span className="font-bold text-xs text-slate-800 dark:text-slate-200 truncate max-w-[200px] block">
                        {data.receiptFileName || 'comprovante.pdf'}
                      </span>
                      <a
                        href={data.receiptUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] transition-colors inline-flex items-center gap-1.5 shadow-sm"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Abrir Documento PDF</span>
                      </a>
                    </div>
                  ) : (
                    <img
                      src={data.receiptUrl}
                      alt="Comprovante de pagamento"
                      className="w-full h-auto object-contain max-h-64"
                    />
                  )
                ) : (
                  <div className="p-8 text-center text-xs text-slate-400">
                    Comprovante armazenado no banco de dados
                  </div>
                )}
              </div>

              <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300 min-w-0">
                <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold text-[10px]">
                  <CheckCircle2 className="w-3 h-3" /> Arquivo Compactado e Gravado no PostgreSQL
                </div>
                <p>
                  <strong>Nome do Arquivo:</strong> {data.receiptFileName || 'comprovante_pix.jpg'}
                </p>
                {data.pix && (
                  <div className="pt-1 space-y-0.5 text-[11px] text-slate-500">
                    <p>
                      <strong>Chave PIX Oficial:</strong> {data.pix.key} ({data.pix.type})
                    </p>
                    {data.pix.name && (
                      <p>
                        <strong>Beneficiário:</strong> {data.pix.name} • {data.pix.city}
                      </p>
                    )}
                  </div>
                )}
                <p className="text-[11px] text-slate-400 leading-relaxed pt-1">
                  Este comprovante fica permanentemente vinculado a todos os {data.totalTickets} nomes selecionados, garantindo rastreabilidade e integridade para auditoria.
                </p>
              </div>
            </div>
          </div>

          {/* Seção 4: Hash de Autenticidade e Transparência */}
          <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                Hash Criptográfico de Verificação (SHA-256)
              </span>
              <button
                type="button"
                onClick={handleCopyHash}
                className="text-[10px] text-emerald-400 hover:text-emerald-300 font-bold flex items-center gap-1 transition-colors"
              >
                {copiedHash ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                {copiedHash ? 'Copiado!' : 'Copiar Hash'}
              </button>
            </div>
            <div className="font-mono text-[11px] text-emerald-300 break-all select-all">
              {data.authenticityHash}
            </div>
            <p className="text-[10px] text-slate-400">
              Assinatura digital única gerada a partir dos bilhetes, dados do comprador e data/hora oficial de registro.
            </p>
          </div>
        </div>

        {/* Rodapé Oficial */}
        <div className="p-4 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-800 text-center text-[11px] text-slate-500 dark:text-slate-400">
          Sistema de Rifa das Cidades Brasileiras • Documento gerado eletronicamente em{' '}
          {new Date().toLocaleDateString('pt-BR')} às {new Date().toLocaleTimeString('pt-BR')}
        </div>
      </div>
    </div>
  );
}
