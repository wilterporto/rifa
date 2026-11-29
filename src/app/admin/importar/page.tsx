'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import * as XLSX from 'xlsx';
import {
  FileSpreadsheet,
  Upload,
  Download,
  CheckCircle2,
  AlertCircle,
  X,
  Play,
  RotateCcw,
  Building2,
} from 'lucide-react';
import { BRAZILIAN_CITIES_200 } from '@/lib/cities';

export default function ImportarExcelPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  // Estados da Barra de Progresso
  const [isImporting, setIsImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0); // 0 a 100%
  const [importedCount, setImportedCount] = useState(0);
  const [totalToImport, setTotalToImport] = useState(0);
  const [importStatusMessage, setImportStatusMessage] = useState<string | null>(null);
  const [importCompleted, setImportCompleted] = useState(false);
  const [isSuperadminRestricted, setIsSuperadminRestricted] = useState(false);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => res.json())
      .then((data) => {
        if (data.user?.role === 'SUPERADMIN') {
          setIsSuperadminRestricted(true);
        }
      })
      .catch(() => {});
  }, []);

  // Baixar modelo de planilha Excel
  const handleDownloadTemplate = () => {
    const wsData = [
      ['Numero', 'Cidade', 'UF'],
      ...BRAZILIAN_CITIES_200.map((c) => [c.number, c.cityName, c.stateUf]),
    ];
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Cidades_200');
    XLSX.writeFile(wb, 'modelo_200_cidades_rifa.xlsx');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.match(/\.(xlsx|xls|csv)$/i)) {
      setFileError('Por favor, selecione um arquivo Excel válido (.xlsx, .xls ou .csv).');
      setSelectedFile(null);
      return;
    }

    setFileError(null);
    setSelectedFile(file);
  };

  /**
   * Processamento e Início da Importação em Massa
   * Regra Obrigatória:
   * "Em importações após selecionar o arquivo e clicar no botão 'Importar' o modal para seleção do arquivo
   * deverá ser fechado e exibida barra de progresso contendo o percentual de importação e o total de registros
   * já importados e o total de registros a serem importados."
   */
  const handleStartImport = async () => {
    if (!selectedFile) {
      setFileError('Selecione um arquivo de planilha antes de importar.');
      return;
    }

    // 1. FECHA O MODAL IMEDIATAMENTE CONFORME A REGRA
    setIsModalOpen(false);

    // 2. Inicia o monitoramento da barra de progresso na tela principal
    setIsImporting(true);
    setImportCompleted(false);
    setImportProgress(0);
    setImportedCount(0);
    setImportStatusMessage('Lendo arquivo Excel e processando registros...');

    try {
      const data = await selectedFile.arrayBuffer();
      const workbook = XLSX.read(data, { type: 'array' });
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      const jsonRows: any[] = XLSX.utils.sheet_to_json(worksheet);

      if (jsonRows.length === 0) {
        throw new Error('A planilha selecionada está vazia ou sem cabeçalhos válidos.');
      }

      // Mapear dados
      const itemsToImport = jsonRows.map((row: any, index: number) => {
        const number = row.Numero || row.numero || row.Number || index + 1;
        const cityName = row.Cidade || row.cidade || row.City || '';
        const stateUf = row.UF || row.uf || row.Estado || '';
        return { number, cityName, stateUf };
      });

      const total = itemsToImport.length;
      setTotalToImport(total);
      setImportStatusMessage(`Preparando inserção em massa de ${total} registros...`);

      // Inserção em lotes de alto desempenho com atualização da barra de progresso
      const BATCH_SIZE = 25;
      let accumulated = 0;

      for (let i = 0; i < total; i += BATCH_SIZE) {
        const batch = itemsToImport.slice(i, i + BATCH_SIZE);

        const res = await fetch('/api/admin/excel/import', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ items: batch }),
        });

        if (!res.ok) {
          const errData = await res.json();
          throw new Error(errData.error || 'Erro durante a inserção em lote');
        }

        accumulated += batch.length;
        const currentCount = Math.min(accumulated, total);
        const percent = Math.round((currentCount / total) * 100);

        setImportedCount(currentCount);
        setImportProgress(percent);
        setImportStatusMessage(`Importando registros... ${currentCount} de ${total}`);

        // Pequeno intervalo para renderização suave da animação
        await new Promise((resolve) => setTimeout(resolve, 120));
      }

      setImportProgress(100);
      setImportedCount(total);
      setImportCompleted(true);
      setImportStatusMessage('Importação concluída com sucesso!');
      setSelectedFile(null);
    } catch (err: any) {
      setImportStatusMessage(`Falha na importação: ${err.message || 'Erro inesperado'}`);
    } finally {
      setIsImporting(false);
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
          O <strong>Super-Administrador</strong> não possui acesso operacional direto à importação de bilhetes em rifas de tenants.
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          A importação de planilhas de cidades e bilhetes é uma ação privativa do administrador da respectiva organização.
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
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <FileSpreadsheet className="w-7 h-7 text-emerald-500" />
            Importação em Massa via Excel
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Processo otimizado para alto desempenho com inserções em massa e barra de progresso em tempo real.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleDownloadTemplate}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-2 border border-slate-200 dark:border-slate-700 transition-colors"
          >
            <Download className="w-4 h-4 text-emerald-500" />
            <span>Baixar Modelo (.xlsx)</span>
          </button>

          <button
            onClick={() => setIsModalOpen(true)}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-emerald-600/30 transition-all"
          >
            <Upload className="w-4 h-4" />
            <span>Selecionar Arquivo Excel</span>
          </button>
        </div>
      </div>

      {/* Card da Barra de Progresso em Tempo Real (Regra Obrigatória) */}
      {(isImporting || importCompleted || totalToImport > 0) && (
        <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-md space-y-5 animate-in fade-in duration-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
                  importCompleted
                    ? 'bg-emerald-500/10 text-emerald-500'
                    : 'bg-emerald-600 text-white animate-pulse'
                }`}
              >
                {importCompleted ? (
                  <CheckCircle2 className="w-6 h-6" />
                ) : (
                  <FileSpreadsheet className="w-6 h-6" />
                )}
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Progresso da Importação em Massa
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {importStatusMessage}
                </p>
              </div>
            </div>

            {/* Percentual em destaque */}
            <div className="text-right">
              <span className="text-3xl font-black text-emerald-600 dark:text-emerald-400">
                {importProgress}%
              </span>
            </div>
          </div>

          {/* Barra Visual de Progresso */}
          <div className="w-full bg-slate-100 dark:bg-slate-800 h-4 rounded-full overflow-hidden p-0.5 border border-slate-200 dark:border-slate-700">
            <div
              className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full transition-all duration-300 shadow-sm"
              style={{ width: `${importProgress}%` }}
            ></div>
          </div>

          {/* Informações detalhadas de contagem */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
            <div>
              <span className="text-slate-400 block font-bold uppercase text-[10px]">
                Total de Registros a Importar:
              </span>
              <span className="text-base font-extrabold text-slate-800 dark:text-slate-200">
                {totalToImport}
              </span>
            </div>

            <div>
              <span className="text-slate-400 block font-bold uppercase text-[10px]">
                Total Já Importados:
              </span>
              <span className="text-base font-extrabold text-emerald-600 dark:text-emerald-400">
                {importedCount}
              </span>
            </div>

            <div>
              <span className="text-slate-400 block font-bold uppercase text-[10px]">
                Status da Operação:
              </span>
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                {importCompleted ? 'Finalizado com Sucesso' : isImporting ? 'Inserindo em Massa...' : 'Pausado'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Orientações e Informações sobre o Processo */}
      <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-500" />
          Como Funciona a Importação de Cidades
        </h3>

        <div className="space-y-3 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          <p>
            1. Você pode baixar nosso <strong>modelo padrão de 200 cidades</strong> clicando em &quot;Baixar Modelo (.xlsx)&quot; no topo da página.
          </p>
          <p>
            2. A planilha aceita as colunas: <code>Numero</code> (1 a 200), <code>Cidade</code> (ex: São Paulo, Rio de Janeiro) e <code>UF</code> (ex: SP, RJ).
          </p>
          <p>
            3. Ao clicar no botão <strong>&quot;Importar&quot;</strong> dentro do modal de seleção, o modal se fecha automaticamente e você pode acompanhar a barra de progresso em tempo real enquanto os dados são inseridos no banco com máxima eficiência.
          </p>
        </div>
      </div>

      {/* Modal para Seleção do Arquivo Excel */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-6 sm:p-8 shadow-2xl space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white">
                  Selecionar Planilha Excel
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Importação otimizada em lote de cidades da rifa.
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {fileError && (
              <div className="p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-xl text-xs text-red-600 dark:text-red-400 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{fileError}</span>
              </div>
            )}

            <div>
              {/* Campo com 1 asterisco vermelho obrigatório */}
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                Arquivo de Planilha Excel <span className="text-red-500">*</span>
              </label>

              <div className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-emerald-500 rounded-2xl p-6 text-center cursor-pointer transition-colors">
                <label className="cursor-pointer block space-y-2">
                  <FileSpreadsheet className="w-10 h-10 text-emerald-500 mx-auto" />
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                    {selectedFile ? selectedFile.name : 'Clique para escolher a planilha'}
                  </span>
                  <span className="text-[11px] text-slate-400 block">
                    Formatos aceitos: .xlsx, .xls ou .csv
                  </span>
                  <input
                    type="file"
                    accept=".xlsx, .xls, .csv"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {/* Ações do Modal */}
            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancelar
              </button>

              {/* Botão que dispara o fechamento do modal e o progresso em tempo real */}
              <button
                type="button"
                onClick={handleStartImport}
                disabled={!selectedFile}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold shadow-lg shadow-emerald-600/30 flex items-center gap-2 transition-all"
              >
                <Play className="w-4 h-4" />
                <span>Importar</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
