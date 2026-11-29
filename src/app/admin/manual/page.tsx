'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Sparkles,
  Ticket,
  Trophy,
  FileSpreadsheet,
  Mail,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Search,
  ExternalLink,
  Printer,
  ChevronRight,
  ArrowRight,
  Lock,
  Percent,
  TrendingUp,
  FileText,
  Clock,
  QrCode,
  DollarSign,
  Smartphone,
  Eye,
  Check,
  Building2,
  FileCheck,
} from 'lucide-react';

interface Section {
  id: string;
  title: string;
  shortDesc: string;
  icon: any;
  badge: string;
}

export default function ManualDoAdministradorPage() {
  const [activeTab, setActiveTab] = useState<string>('primeiros-passos');
  const [searchTerm, setSearchTerm] = useState('');

  const sections: Section[] = [
    {
      id: 'primeiros-passos',
      title: '1. Primeiros Passos & Painel',
      shortDesc: 'Acesso, navegação e visão geral da sua organização.',
      icon: Building2,
      badge: 'Início',
    },
    {
      id: 'gestao-rifas',
      title: '2. Criação & Gestão de Rifas',
      shortDesc: 'Configuração de bilhetes, prêmios, PIX e meta de vendas.',
      icon: Sparkles,
      badge: 'Essencial',
    },
    {
      id: 'bilhetes-comprovantes',
      title: '3. Bilhetes & Comprovantes',
      shortDesc: 'Auditoria de pagamentos (JPG, PNG, PDF) e aprovação em lote.',
      icon: Ticket,
      badge: 'Operação',
    },
    {
      id: 'importacao-excel',
      title: '4. Importação em Massa Excel',
      shortDesc: 'Carga ultrarrápida de bilhetes com barra de progresso.',
      icon: FileSpreadsheet,
      badge: 'Otimização',
    },
    {
      id: 'sala-sorteio',
      title: '5. Sala de Sorteios',
      shortDesc: 'Execução do sorteio seguro com contemplados distintos.',
      icon: Trophy,
      badge: 'Resultados',
    },
    {
      id: 'smtp-emails',
      title: '6. E-mails & Servidor SMTP',
      shortDesc: 'Envio automático de recibos eletrônicos e notificações.',
      icon: Mail,
      badge: 'Comunicação',
    },
    {
      id: 'faq-seguranca',
      title: '7. Segurança & Dúvidas (FAQ)',
      shortDesc: 'Regras de integridade, bloqueio de exclusão e suporte.',
      icon: ShieldCheck,
      badge: 'Diretrizes',
    },
  ];

  const filteredSections = searchTerm.trim()
    ? sections.filter(
        (s) =>
          s.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          s.shortDesc.toLowerCase().includes(searchTerm.toLowerCase())
      )
    : sections;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-8 print:p-0 print:space-y-6">
      {/* Top Banner do Manual */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900 border border-emerald-900/40 p-6 sm:p-8 text-white shadow-xl shadow-emerald-950/20">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Guia Oficial do Administrador do Tenant</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Manual de Orientação e Uso do Sistema
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Bem-vindo ao <strong>RifaCloud</strong>! Este guia reúne o passo a passo completo para você gerenciar suas rifas digitais com máxima eficiência, transparência e segurança.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 print:hidden">
            <button
              onClick={handlePrint}
              className="px-4 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 text-white font-bold text-xs flex items-center gap-2 border border-slate-700 transition-all shadow-md"
              title="Imprimir ou Salvar Manual em PDF"
            >
              <Printer className="w-4 h-4 text-emerald-400" />
              <span>Imprimir / PDF</span>
            </button>
            <Link
              href="/admin/rifas"
              className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-xs flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition-all"
            >
              <Sparkles className="w-4 h-4" />
              <span>Criar Nova Rifa</span>
            </Link>
          </div>
        </div>

        {/* Barra de Busca no Manual */}
        <div className="mt-6 pt-6 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:hidden">
          <div className="relative w-full max-w-md">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar no manual (ex: PIX, Sorteio, PDF, Excel, Percentual)..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-950/60 border border-slate-700/80 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div className="text-[11px] text-slate-400 font-medium">
            RifaCloud • Versão do Sistema: <span className="text-emerald-400 font-mono font-bold">v1.0.0</span>
          </div>
        </div>
      </div>

      {/* Conteúdo em 2 colunas: Navegação Lateral (Desktop) + Conteúdo Principal */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Menu de Navegação dos Capítulos */}
        <div className="lg:col-span-4 space-y-2 print:hidden sticky top-6">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider px-2 mb-3">
            Capítulos do Manual
          </div>
          <div className="space-y-1.5">
            {filteredSections.map((sec) => {
              const Icon = sec.icon;
              const isActive = activeTab === sec.id;
              return (
                <button
                  key={sec.id}
                  onClick={() => setActiveTab(sec.id)}
                  className={`w-full text-left p-3.5 rounded-2xl border transition-all flex items-start gap-3 group ${
                    isActive
                      ? 'bg-emerald-600 text-white border-emerald-500 shadow-md shadow-emerald-600/20'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-emerald-500/50'
                  }`}
                >
                  <div
                    className={`p-2 rounded-xl shrink-0 transition-colors ${
                      isActive
                        ? 'bg-white/10 text-white'
                        : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 group-hover:bg-emerald-500 group-hover:text-slate-950'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-bold text-xs truncate">
                        {sec.title}
                      </span>
                      <span
                        className={`text-[9px] px-1.5 py-0.5 rounded font-mono font-bold uppercase shrink-0 ${
                          isActive
                            ? 'bg-white/20 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                        }`}
                      >
                        {sec.badge}
                      </span>
                    </div>
                    <p
                      className={`text-[11px] mt-0.5 line-clamp-1 ${
                        isActive ? 'text-emerald-100' : 'text-slate-400 dark:text-slate-400'
                      }`}
                    >
                      {sec.shortDesc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Card de Apoio Rápido */}
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-900 dark:text-amber-300 space-y-2 mt-4 text-xs">
            <div className="font-bold flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
              <span>Regra de Ouro do Sistema</span>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
              Todos os campos de cadastro marcados com <span className="text-red-500 font-bold">*</span> são estritamente obrigatórios. Registros com dependências ativas não permitem exclusão física, garantindo total integridade de dados.
            </p>
          </div>
        </div>

        {/* Painel de Leitura do Capítulo Ativo */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm space-y-8 text-slate-800 dark:text-slate-200 text-xs sm:text-sm leading-relaxed">
          {/* ========================================================= */}
          {/* CAPÍTULO 1: PRIMEIROS PASSOS */}
          {/* ========================================================= */}
          {(activeTab === 'primeiros-passos' || searchTerm) && (
            <div className="space-y-6">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider block mb-1">
                  Capítulo 1
                </span>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Building2 className="w-6 h-6 text-emerald-500" />
                  Primeiros Passos & Painel do Tenant
                </h2>
                <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">
                  Como fazer login, navegar pelo ambiente do seu tenant e compreender a interface.
                </p>
              </div>

              <div className="space-y-4">
                <h3 className="font-bold text-slate-900 dark:text-white text-base">
                  1.1. Login e Acesso com Credenciais Exclusivas
                </h3>
                <p>
                  O seu acesso é concedido pelo <strong>Super-Administrador</strong> no momento do credenciamento da sua organização. Para entrar:
                </p>
                <ol className="list-decimal pl-5 space-y-2">
                  <li>
                    Acesse a página de login em <code>/login</code>.
                  </li>
                  <li>
                    Informe o seu <strong>E-mail de Acesso</strong> e sua <strong>Senha</strong>.
                  </li>
                  <li>
                    Clique em <strong>Entrar no Sistema</strong>. O sistema realiza autenticação por tokens seguros assinados (JWT) com proteção contra ataques de força bruta.
                  </li>
                </ol>

                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    <span>Isolamento Exclusivo do seu Tenant</span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 text-xs">
                    Você possui acesso <strong>exclusivo</strong> às rifas, bilhetes e participantes da sua própria organização. Você não visualiza dados de outras entidades, garantindo sigilo e conformidade com a LGPD.
                  </p>
                </div>

                <h3 className="font-bold text-slate-900 dark:text-white text-base pt-2">
                  1.2. Recursos do Topo da Tela (Header)
                </h3>
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    <strong>Nome do Usuário e Avatar:</strong> localizado no canto superior direito. Ao clicar, você acessa seu cadastro e o botão de encerramento de sessão (Logout).
                  </li>
                  <li>
                    <strong>Data e Hora do Último Acesso:</strong> exibida logo abaixo do seu nome, informando com exatidão quando você esteve conectado anteriormente para sua segurança.
                  </li>
                  <li>
                    <strong>Alternador de Tema (Modo Claro / Modo Escuro):</strong> botão em formato de Sol/Lua para alternar a interface para o tema que for mais confortável para sua visão.
                  </li>
                </ul>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* CAPÍTULO 2: GESTÃO DE RIFAS */}
          {/* ========================================================= */}
          {(activeTab === 'gestao-rifas' || searchTerm) && (
            <div className="space-y-6 pt-4 border-t border-slate-100 dark:border-slate-800">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider block mb-1">
                  Capítulo 2
                </span>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Sparkles className="w-6 h-6 text-emerald-500" />
                  Criação & Gestão Completa de Rifas
                </h2>
                <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">
                  Configure títulos, prêmios, temas dos bilhetes, dados bancários do PIX e meta de vendas.
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">
                    2.1. Como Criar uma Nova Rifa Passo a Passo
                  </h3>
                  <Link
                    href="/admin/rifas"
                    className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
                  >
                    <span>Ir para Gerenciar Rifas</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-1.5">
                    <span className="font-bold text-emerald-600 dark:text-emerald-400 text-xs block">
                      Passo 1 • Informações Básicas
                    </span>
                    <h4 className="font-bold text-slate-900 dark:text-white">
                      Título e Valor do Bilhete
                    </h4>
                    <p className="text-slate-600 dark:text-slate-400 text-xs">
                      Dê um nome atrativo à sua rifa e estabeleça o valor unitário por bilhete (ex: R$ 20,00).
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-1.5">
                    <span className="font-bold text-emerald-600 dark:text-emerald-400 text-xs block">
                      Passo 2 • Quantidade de Bilhetes
                    </span>
                    <h4 className="font-bold text-slate-900 dark:text-white">
                      100, 200, 300, 400 ou 500
                    </h4>
                    <p className="text-slate-600 dark:text-slate-400 text-xs">
                      Selecione uma das opções enumeradas oficiais da plataforma para dimensionar sua rifa.
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-1.5">
                    <span className="font-bold text-emerald-600 dark:text-emerald-400 text-xs block">
                      Passo 3 • Tipo de Bilhete
                    </span>
                    <h4 className="font-bold text-slate-900 dark:text-white">
                      Nomes Temáticos ou Números
                    </h4>
                    <p className="text-slate-600 dark:text-slate-400 text-xs">
                      Escolha entre <strong>Nomes Temáticos</strong> (Cidades Brasileiras, Carros, Animais, etc.) ou <strong>Números Sequenciais</strong> (Nº 001 a Nº 200).
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-1.5">
                    <span className="font-bold text-emerald-600 dark:text-emerald-400 text-xs block">
                      Passo 4 • Chave PIX
                    </span>
                    <h4 className="font-bold text-slate-900 dark:text-white">
                      Recebimento Direto
                    </h4>
                    <p className="text-slate-600 dark:text-slate-400 text-xs">
                      Informe o tipo de chave (CPF, CNPJ, E-mail, Telefone ou Aleatória), o nome do recebedor e a cidade para geração do QR Code.
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-900 dark:text-amber-300 space-y-2">
                  <div className="font-bold flex items-center gap-2">
                    <Percent className="w-4 h-4 text-amber-500" />
                    <span>Percentual Mínimo de Vendas para o Sorteio</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Você pode definir um percentual mínimo de vendas (ex: <strong>80%</strong>). Caso as vendas não alcancem esse percentual mínimo estipulado, o sistema <strong>bloqueia automaticamente o sorteio</strong> até que a meta seja atingida ou o percentual seja readequado.
                  </p>
                </div>

                <h3 className="font-bold text-slate-900 dark:text-white text-base pt-2">
                  2.2. Link Compartilhável Exclusivo da Rifa (Slug Aleatório)
                </h3>
                <p>
                  Cada rifa criada gera um <strong>slug aleatório seguro</strong> (ex: <code>rc-a31b4486</code>). Esse endereço é o link oficial que você divulgará nas redes sociais e WhatsApp:
                </p>
                <div className="p-3 bg-slate-100 dark:bg-slate-800 rounded-xl font-mono text-xs text-emerald-600 dark:text-emerald-400 font-bold">
                  https://seusite.com/r/rc-xxxxxxxx
                </div>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* CAPÍTULO 3: BILHETES & COMPROVANTES */}
          {/* ========================================================= */}
          {(activeTab === 'bilhetes-comprovantes' || searchTerm) && (
            <div className="space-y-6 pt-4 border-t border-slate-100 dark:border-slate-800">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider block mb-1">
                  Capítulo 3
                </span>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Ticket className="w-6 h-6 text-emerald-500" />
                  Gestão de Bilhetes, Pedidos & Comprovantes
                </h2>
                <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">
                  Audite comprovantes em alta resolução (JPG, PNG ou PDF) e aprove ou rejeite pedidos em lote.
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">
                    3.1. Compra Agrupada de Múltiplos Nomes (1 Único Comprovante)
                  </h3>
                  <Link
                    href="/admin/bilhetes"
                    className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
                  >
                    <span>Ir para Bilhetes</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <p>
                  Quando um participante escolhe vários nomes na tela pública, o RifaCloud gera um identificador único de compra (<code>purchaseGroupId</code>).
                </p>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>O comprador realiza <strong>um único pagamento PIX</strong> com o valor total dos bilhetes.</li>
                  <li>Anexa <strong>um único comprovante de pagamento</strong>.</li>
                  <li>No painel do administrador, você pode <strong>aprovar ou rejeitar todos os nomes do participante de uma só vez</strong> com 1 clique!</li>
                </ul>

                <h3 className="font-bold text-slate-900 dark:text-white text-base pt-2">
                  3.2. Formatos de Comprovantes Suportados
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-1">
                    <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <Smartphone className="w-4 h-4 text-emerald-500" />
                      <span>Imagens (JPG, PNG, WEBP)</span>
                    </div>
                    <p className="text-slate-500 text-xs">
                      O sistema compacta a imagem automaticamente no navegador do comprador antes do envio, garantindo rapidez e economia de espaço.
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-1">
                    <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <FileText className="w-4 h-4 text-rose-500" />
                      <span>Documentos em PDF (Até 1MB)</span>
                    </div>
                    <p className="text-slate-500 text-xs">
                      Comprovantes de bancos exportados em PDF são aceitos e visualizados com leitor integrado de alta definição diretamente na tela.
                    </p>
                  </div>
                </div>

                <h3 className="font-bold text-slate-900 dark:text-white text-base pt-2">
                  3.3. Emissão de Recibo Digital com Hash SHA-256
                </h3>
                <p>
                  Ao aprovar o bilhete, o status muda imediatamente para <strong>PAGO</strong> e é gerado um <strong>recibo oficial</strong> acessível em <code>/recibo/[id]</code>, contendo data, hora, dados do comprador, comprovante visual e um hash SHA-256 à prova de adulteração.
                </p>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* CAPÍTULO 4: IMPORTAÇÃO EXCEL */}
          {/* ========================================================= */}
          {(activeTab === 'importacao-excel' || searchTerm) && (
            <div className="space-y-6 pt-4 border-t border-slate-100 dark:border-slate-800">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider block mb-1">
                  Capítulo 4
                </span>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <FileSpreadsheet className="w-6 h-6 text-emerald-500" />
                  Importação Rápida em Massa via Excel
                </h2>
                <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">
                  Carregue listas customizadas de cidades ou nomes com processamento otimizado em lote.
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">
                    4.1. Estrutura da Planilha
                  </h3>
                  <Link
                    href="/admin/importar"
                    className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
                  >
                    <span>Ir para Importar Excel</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <p>
                  Você pode importar sua própria lista através de uma planilha Excel (<code>.xlsx</code> ou <code>.xls</code>) com o seguinte cabeçalho na primeira linha:
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                    <thead className="bg-slate-100 dark:bg-slate-800 font-bold">
                      <tr>
                        <th className="p-2 border-r border-slate-200 dark:border-slate-700">Numero</th>
                        <th className="p-2 border-r border-slate-200 dark:border-slate-700">Cidade</th>
                        <th className="p-2">UF</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                      <tr>
                        <td className="p-2 border-r border-slate-200 dark:border-slate-700">1</td>
                        <td className="p-2 border-r border-slate-200 dark:border-slate-700">Quebrangulo</td>
                        <td className="p-2">AL</td>
                      </tr>
                      <tr>
                        <td className="p-2 border-r border-slate-200 dark:border-slate-700">2</td>
                        <td className="p-2 border-r border-slate-200 dark:border-slate-700">Jacaré dos Homens</td>
                        <td className="p-2">AL</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <h3 className="font-bold text-slate-900 dark:text-white text-base pt-2">
                  4.2. Experiência de Importação em Alta Performance
                </h3>
                <p>
                  Em total respeito às diretrizes do sistema, ao selecionar o arquivo e clicar no botão <strong>Importar</strong>:
                </p>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>O modal de seleção é fechado imediatamente.</li>
                  <li>Uma <strong>barra de progresso em tempo real</strong> é exibida na tela.</li>
                  <li>Você visualiza a <strong>porcentagem concluída</strong>, o <strong>total de registros já gravados</strong> e o <strong>total a importar</strong>.</li>
                  <li>A inserção é feita em massa (Bulk Insert) no PostgreSQL, garantindo que mesmo centenas de nomes sejam gravados em poucos segundos.</li>
                </ul>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* CAPÍTULO 5: SALA DE SORTEIO */}
          {/* ========================================================= */}
          {(activeTab === 'sala-sorteio' || searchTerm) && (
            <div className="space-y-6 pt-4 border-t border-slate-100 dark:border-slate-800">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider block mb-1">
                  Capítulo 5
                </span>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Trophy className="w-6 h-6 text-emerald-500" />
                  Sala de Sorteios & Transparência
                </h2>
                <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">
                  Realize os sorteios de forma auditável, garantindo contemplados distintos e conformidade com a meta de vendas.
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">
                    5.1. Regras do Sorteio no RifaCloud
                  </h3>
                  <Link
                    href="/admin/sorteio"
                    className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
                  >
                    <span>Ir para Sala de Sorteio</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="space-y-3">
                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-1">
                    <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <Percent className="w-4 h-4 text-amber-500" />
                      <span>1. Validação da Meta Mínima de Vendas</span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300 text-xs">
                      Se você configurou uma meta mínima de vendas no cadastro da rifa, o botão de sorteio só é liberado quando a porcentagem de bilhetes pagos for igual ou superior à meta. Isso protege sua organização contra sorteios deficitários.
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-1">
                    <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-500" />
                      <span>2. Contemplados Distintos (Sem Repetição de Bilhete)</span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300 text-xs">
                      O algoritmo oficial assegura que um mesmo bilhete nunca seja sorteado duas vezes. Cada prêmio terá um ganhador único, garantindo transparência máxima aos participantes.
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-1">
                    <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-teal-500" />
                      <span>3. Sorteio Individual ou Coletivo</span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300 text-xs">
                      Você pode sortear prêmio por prêmio (com efeito roleta e suspense) ou utilizar o botão <strong>Sortear Todos os Prêmios</strong>, que abre um modal seguro de confirmação da plataforma e contempla todos os prêmios instantaneamente.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* CAPÍTULO 6: SMTP E E-MAILS */}
          {/* ========================================================= */}
          {(activeTab === 'smtp-emails' || searchTerm) && (
            <div className="space-y-6 pt-4 border-t border-slate-100 dark:border-slate-800">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider block mb-1">
                  Capítulo 6
                </span>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Mail className="w-6 h-6 text-emerald-500" />
                  E-mails & Configuração do Servidor SMTP
                </h2>
                <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">
                  Configure o servidor de e-mail da sua organização para envio automático dos recibos aos participantes.
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">
                    6.1. Como Configurar seu SMTP em "Meu Perfil"
                  </h3>
                  <Link
                    href="/admin/perfil"
                    className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
                  >
                    <span>Ir para Meu Perfil</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <p>
                  Quando o participante opta por receber o comprovante por e-mail, o sistema utiliza o servidor SMTP cadastrado pela sua organização:
                </p>

                <ol className="list-decimal pl-5 space-y-2">
                  <li>
                    Acesse a aba <strong>Meu Perfil</strong> na barra lateral.
                  </li>
                  <li>
                    Localize a seção <strong>Servidor de E-mail (SMTP do Tenant)</strong>.
                  </li>
                  <li>
                    Preencha o <strong>Servidor SMTP</strong> (ex: <code>smtp.seudominio.com.br</code>), a <strong>Porta</strong> (ex: <code>587</code> ou <code>465</code>), o <strong>Usuário</strong> e a <strong>Senha</strong>.
                  </li>
                  <li>
                    Clique em <strong>Testar Conexão SMTP</strong>. O sistema dispara uma mensagem de teste para verificar se as credenciais estão corretas.
                  </li>
                  <li>
                    Após o teste com sucesso, clique em <strong>Salvar Configurações SMTP</strong>.
                  </li>
                </ol>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* CAPÍTULO 7: FAQ E SEGURANÇA */}
          {/* ========================================================= */}
          {(activeTab === 'faq-seguranca' || searchTerm) && (
            <div className="space-y-6 pt-4 border-t border-slate-100 dark:border-slate-800">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider block mb-1">
                  Capítulo 7
                </span>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <ShieldCheck className="w-6 h-6 text-emerald-500" />
                  Boas Práticas de Segurança & Perguntas Frequentes
                </h2>
                <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">
                  Diretrizes de proteção de dados, integridade e respostas às dúvidas mais comuns.
                </p>
              </div>

              <div className="space-y-4">
                <h3 className="font-bold text-slate-900 dark:text-white text-base">
                  Perguntas Frequentes (FAQ)
                </h3>

                <div className="space-y-3">
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-1">
                    <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <HelpCircle className="w-4 h-4 text-emerald-500" />
                      Posso excluir uma rifa ou bilhete já reservado?
                    </h4>
                    <p className="text-slate-600 dark:text-slate-300 text-xs">
                      Não. O sistema aplica a regra mandatória de integridade: <strong>dados cadastrados com dependência em outras tabelas não podem ser excluídos</strong>. Caso um bilhete tenha sido reservado por engano, você deve <strong>rejeitar</strong> o pedido para que ele volte ao status DISPONÍVEL.
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-1">
                    <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <HelpCircle className="w-4 h-4 text-emerald-500" />
                      Como funciona a exclusão lógica dos registros?
                    </h4>
                    <p className="text-slate-600 dark:text-slate-300 text-xs">
                      O RifaCloud nunca deleta registros permanentemente do banco de dados (Hard Delete). Todas as exclusões aplicam o conceito de <strong>exclusão lógica (Soft Delete)</strong>, registrando data, hora e autor na tabela de auditoria para fins de compliance.
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-1">
                    <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <HelpCircle className="w-4 h-4 text-emerald-500" />
                      O que acontece se minha organização for suspensa pelo Superadmin?
                    </h4>
                    <p className="text-slate-600 dark:text-slate-300 text-xs">
                      Em caso de suspensão preventiva pelo Super-Administrador, o acesso do administrador ao painel e a realização de reservas e visualização de rifas na página pública ficam temporariamente bloqueados até que o status seja reativado.
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-1">
                    <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <HelpCircle className="w-4 h-4 text-emerald-500" />
                      Como verificar a autenticidade de um recibo de comprador?
                    </h4>
                    <p className="text-slate-600 dark:text-slate-300 text-xs">
                      Cada recibo possui um <strong>Protocolo Único</strong> e uma <strong>Assinatura Criptográfica SHA-256</strong> gerada a partir dos dados do pagamento. Qualquer pessoa pode consultar o link público <code>/recibo/[id]</code> para atestar que o recibo foi autenticado oficialmente pelo sistema.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
