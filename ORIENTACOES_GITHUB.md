# 🇧🇷 Sistema de Rifa das 200 Cidades Brasileiras — Guia e Orientações para o GitHub

Este documento reúne todas as orientações necessárias para versionamento no **GitHub**, configuração do ambiente de desenvolvimento, execução de testes automatizados e implantação em produção na **Vercel** com banco de dados **PostgreSQL**.

---

## 📌 Sumário
1. [Visão Geral do Projeto](#-visão-geral-do-projeto)
2. [Regras de Negócio e Funcionalidades](#-regras-de-negócio-e-funcionalidades)
3. [Tecnologias Utilizadas](#-tecnologias-utilizadas)
4. [Estrutura de Pastas](#-estrutura-de-pastas)
5. [Preparação do Repositório no GitHub](#-preparação-do-repositório-no-github)
6. [Instalação e Execução Local](#-instalação-e-execução-local)
7. [Deploy na Vercel](#-deploy-na-vercel)
8. [Credenciais de Acesso Administrativo](#-credenciais-de-acesso-administrativo)
9. [Segurança e Diretrizes Mandatórias](#-segurança-e-diretrizes-mandatórias)
10. [Bateria de Testes Automatizados](#-bateria-de-testes-automatizados)

---

## 📖 Visão Geral do Projeto

Sistema moderno, responsivo e seguro de rifa digital com suporte à criação dinâmica de rifas contendo **100, 200, 300, 400 ou 500** bilhetes, opção de **Nomes Temáticos** ou **Números Sequenciais**, catálogo expandido com 500 itens únicos para 7 temas pré-definidos (incluindo cidades curiosas com Quebrangulo - AL, Jacaré dos Homens - AL e Marimbondo - AL no topo), quantidade configurável de prêmios (1 a 10 prêmios) e armazenamento persistente de imagens no banco PostgreSQL (`bytea`).

---

## 🎯 Regras de Negócio e Funcionalidades

1. **Criação de Rifas Flexível (`/admin/rifas`):**
   - **Quantidades Permitidas:** 100, 200, 300, 400 ou 500 bilhetes.
   - **Modo do Bilhete:** "Nomes Temáticos" ou "Números Sequenciais" (gerados de 1 até a quantidade).
   - **7 Catálogos Temáticos Pré-definidos (500 itens únicos cada):**
     1. `"Nomes de pessoas"` (500 nomes comuns e populares no Brasil).
     2. `"Nomes de Cidade do Brasil"` (500 municípios de todos os estados brasileiros no formato `Cidade - UF`).
     3. `"Nomes de carros"` (500 modelos de veículos conhecidos no país).
     4. `"Nomes diferentes de cidades do Brasil"` (500 cidades inusitadas, mantendo as 200 originais com Quebrangulo, Jacaré dos Homens e Marimbondo no topo).
     5. `"Nomes de animais"` (500 animais da fauna brasileira e global).
     6. `"Nomes de pássaros"` (500 aves e pássaros).
     7. `"Nomes povos indígenas brasileiros"` (500 etnias e povos indígenas originários).
   - **Quantidade Configurável de Prêmios:** O criador define quantos prêmios a rifa terá (de 1 a 10 prêmios) com títulos e descrições individuais.
   - **Preço Configurável:** Valor personalizável por bilhete (padrão R$ 20,00).

2. **Compra de Múltiplos Nomes com Único Comprovante:**
   - O participante pode selecionar 1, 2 ou mais nomes/números no grid.
   - O sistema calcula o valor total (`quantidade * preço`) em tempo real.
   - Ao avançar, é preenchido um **único cadastro** (Nome, WhatsApp, E-mail) e anexado **um único comprovante PIX**.
   - Os bilhetes são agrupados por um `purchaseGroupId`, permitindo ao administrador aprovar ou rejeitar todos os nomes do participante de uma só vez.

3. **Armazenamento no Banco de Dados (PostgreSQL / Vercel):**
   - O comprovante anexado é armazenado em formato binário (`Bytes` / `bytea`) na tabela `Bilhete` do PostgreSQL.
   - A exibição do comprovante é realizada pelo endpoint seguro `/api/images/bilhete/[id]` com cache privado e validação de tipos MIME.

4. **Sorteio Auditável com Ganhadores Distintos:**
   - O algoritmo de sorteio garante que **cada prêmio contemple um bilhete distinto**, bloqueando repetições.
   - Os bilhetes contemplados recebem destaque com moldura dourada e selo do prêmio na página principal.

---

## 💻 Tecnologias Utilizadas

* **Framework:** Next.js 14 (App Router)
* **Linguagem:** TypeScript
* **Estilização:** Tailwind CSS (com suporte nativo a Dark/Light Mode)
* **ORM:** Prisma ORM
* **Banco de Dados:** PostgreSQL (compatível com Neon, Supabase, Vercel Postgres ou instância local)
* **Autenticação:** Sessão stateless segura via JWT assinado em cookies `HttpOnly`, `Secure` e `SameSite=Lax`
* **Validação de Dados:** Zod e sanitização contra injeção e XSS

---

## 📂 Estrutura de Pastas

```text
├── .env.example              # Modelo das variáveis de ambiente para o GitHub
├── .gitignore                # Regras de exclusão de arquivos (ignora .env, .next, node_modules)
├── next.config.js            # Configuração do Next.js e cabeçalhos de segurança (CSP, HSTS, etc.)
├── package.json              # Dependências e scripts do projeto
├── README.md                 # Apresentação do projeto no GitHub
├── ORIENTACOES_GITHUB.md     # Este guia completo de orientações
├── vercel.json               # Configurações de rotas para a Vercel
├── prisma/
│   ├── schema.prisma         # Modelagem do banco de dados PostgreSQL
│   └── seed.js               # Script de carga inicial (200 cidades, 4 prêmios, tenants e usuários)
├── src/
│   ├── app/
│   │   ├── api/              # Endpoints da API REST (autenticação, bilhetes, sorteio, auditoria)
│   │   ├── admin/            # Painel administrativo (dashboard, bilhetes, sorteio, auditoria, tenants)
│   │   ├── login/            # Tela de autenticação com rate limiting e proteção contra força bruta
│   │   ├── globals.css       # Estilos globais e suporte a temas claro/escuro
│   │   ├── layout.tsx        # Layout raiz com injeção de fontes e cabeçalhos
│   │   └── page.tsx          # Página pública da rifa com grid de 200 cidades e carrinho de compras
│   ├── components/           # Componentes reutilizáveis (Header com perfil e último acesso, Sidebar, ThemeToggle)
│   └── lib/                  # Utilitários (Prisma client, auditoria, cidades, enums, segurança)
└── tests/
    └── system-verification.js # Bateria automatizada com 29 testes de integridade
```

---

## 🚀 Preparação do Repositório no GitHub

### 1. Criar o Repositório no GitHub
1. Acesse [github.com/new](https://github.com/new).
2. Dê um nome ao repositório (ex: `rifa-cidades-brasil`).
3. Deixe o repositório como **Privado** ou **Público** (conforme sua preferência).
4. **Importante:** Não marque a opção de adicionar README, .gitignore ou licença (o projeto já possui esses arquivos configurados).

### 2. Comandos Git para Envio do Projeto

Abra o terminal na pasta raiz do projeto (`c:\Users\pc\source\rifa`) e execute os comandos abaixo:

```bash
# 1. Verificar o status dos arquivos
git status

# 2. Adicionar as alterações limpas ao controle de versão
git add .

# 3. Criar o commit inicial estruturado
git commit -m "feat: sistema completo de rifa das 200 cidades brasileiras com multi-compra e PostgreSQL"

# 4. Vincular o repositório remoto do GitHub (substitua pelo link do seu repositório)
git remote add origin https://github.com/SEU_USUARIO/rifa-cidades-brasil.git

# 5. Definir a branch principal como main
git branch -M main

# 6. Enviar para o GitHub
git push -u origin main
```

> [!IMPORTANT]
> O arquivo `.gitignore` foi rigorosamente configurado para **nunca enviar arquivos sensíveis ao GitHub**, como `.env` (credenciais e senhas locais), `.next/` (artefatos de build) e arquivos de banco locais (`*.db`). O arquivo `.env.example` serve de base para outros desenvolvedores ou para o ambiente da Vercel.

---

## 🛠️ Instalação e Execução Local

### Pré-requisitos
* **Node.js:** Versão 18.17 ou superior
* **PostgreSQL:** Instância local ou em nuvem ativa na porta 5432

### Passo a Passo

```bash
# 1. Clonar o repositório
git clone https://github.com/SEU_USUARIO/rifa-cidades-brasil.git
cd rifa-cidades-brasil

# 2. Instalar as dependências do projeto
npm install

# 3. Configurar as variáveis de ambiente
cp .env.example .env
# Edite o arquivo .env com a string de conexão do seu PostgreSQL

# 4. Criar as tabelas no PostgreSQL via Prisma
npx prisma db push

# 5. Executar o semeio inicial (popula as 200 cidades, 4 prêmios, tenants e superadmin)
node prisma/seed.js

# 6. Rodar a bateria de testes automatizados
node tests/system-verification.js

# 7. Iniciar o servidor de desenvolvimento
npm run dev
```

* **Aplicação Pública:** [http://localhost:3000](http://localhost:3000)
* **Painel Administrativo:** [http://localhost:3000/login](http://localhost:3000/login)

---

## ☁️ Deploy na Vercel

A aplicação foi projetada com arquitetura serverless totalmente compatível com a **Vercel**.

### Passo a Passo para Implantação

1. **Provisionar um Banco de Dados PostgreSQL na Nuvem:**
   * Crie uma instância gratuita em qualquer provedor de PostgreSQL compatível, como:
     - [Neon](https://neon.tech)
     - [Supabase](https://supabase.com)
     - [Vercel Postgres](https://vercel.com/docs/storage/vercel-postgres)
   * Obtenha a string de conexão (ex: `postgresql://user:password@ep-xyz.neon.tech/rifa_db?sslmode=require`).

2. **Conectar o Repositório no Dashboard da Vercel:**
   * Acesse [vercel.com/new](https://vercel.com/new) e importe o repositório do GitHub.
   * Selecione o Framework Preset como **Next.js**.

3. **Configurar as Variáveis de Ambiente (Environment Variables):**
   No formulário da Vercel, adicione as seguintes variáveis:
   
   | Nome da Variável | Descrição / Exemplo |
   |---|---|
   | `DATABASE_URL` | String de conexão do PostgreSQL na nuvem com SSL |
   | `JWT_SECRET` | Chave secreta segura com mais de 64 caracteres |
   | `NEXT_PUBLIC_APP_URL` | URL de produção da Vercel (ex: `https://rifa-cidades.vercel.app`) |

4. **Executar a Migração e o Seed no Banco da Nuvem:**
   Antes ou logo após o primeiro deploy, execute localmente apontando para o banco da nuvem:
   ```bash
   # Exemplo via terminal local apontando para a URL da nuvem
   DATABASE_URL="sua-url-do-postgres-na-nuvem" npx prisma db push
   DATABASE_URL="sua-url-do-postgres-na-nuvem" node prisma/seed.js
   ```

5. **Deploy Automático:**
   * A cada `git push` na branch `main`, a Vercel executará o build de produção e atualizará a aplicação automaticamente sem downtime.

---

## 🔐 Credenciais de Acesso Administrativo

O script de semeio (`prisma/seed.js`) cria automaticamente os seguintes usuários para administração do sistema:

| Perfil | E-mail | Senha Padrão | Escopo de Acesso |
|---|---|---|---|
| **Superadmin** | `superadmin@rifa.com.br` | `SuperAdmin@2026` | Acesso global, gestão de todos os tenants e visualização irrestrita da auditoria geral |
| **Admin do Tenant** | `admin@rifa.com.br` | `Admin@2026` | Gestão de bilhetes, aprovação de comprovantes e realização do sorteio da rifa |

> [!CAUTION]
> Ao subir o sistema em ambiente de produção real, acesse imediatamente o painel de perfil (`/admin/perfil`) e altere as senhas padrão de ambos os usuários.

---

## 🛡️ Segurança e Diretrizes Mandatórias Atendidas

O projeto segue à risca os padrões e regras solicitados:

* **Sinalização de Campos Obrigatórios:** Todos os campos obrigatórios em formulários possuem um único asterisco vermelho: `<span className="text-red-500">*</span>`.
* **Exclusão Lógica e Integridade:** Nenhuma exclusão física de registros é permitida no banco de dados. Todas as entidades usam o padrão `deletedAt`. Entidades com dependências de dados ativas (ex: bilhetes com comprovante ou rifas com vendas) têm a exclusão bloqueada por validação estrita (`canDeleteEntity`).
* **Paginação Padronizada:** Todas as tabelas de listagem no painel administrativo implementam paginação com limite de **30 registros por página**.
* **Importação Excel em Massa Otimizada:**
  * O modal de seleção é fechado imediatamente ao clicar em "Importar".
  * Uma barra de progresso exibe em tempo real a porcentagem, a contagem de registros processados e o total a ser importado.
  * Inserções no banco de dados em lotes otimizados com `createMany`.
* **Opções como Enumeradores:** Todas as opções e status do sistema são modelados através de `Enums` nativos do TypeScript e Prisma.
* **Layout com Sidebar e Temas Claro/Escuro:** Navegação intuitiva com menu lateral e alternância de temas com persistência local (`localStorage`) e suporte a classes `dark:` do Tailwind CSS.
* **Módulo Multitenant e Auditoria:** Rastreabilidade completa de todas as ações sensíveis (criação, edição, aprovação de comprovantes, realização de sorteios e logins), acessíveis com exclusividade pelo perfil **Superadmin**.
* **Cabeçalho com Identificação e Último Acesso:** No canto superior direito, são exibidos o nome do usuário, dropdown de perfil e a data/hora exata do último acesso ao sistema.
* **Proteção Avançada:**
  * **SQL Injection:** Totalmente protegido via Prepared Statements nativos do Prisma ORM.
  * **XSS:** Escape e sanitização contextual no frontend e backend.
  * **Cookies:** Cookies com flags `HttpOnly`, `Secure` e `SameSite=Lax`.
  * **Headers de Segurança:** `Content-Security-Policy` (CSP), `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Strict-Transport-Security` (HSTS).
  * **Upload Seguro:** Verificação de MIME-type e armazenamento binário no PostgreSQL sem execução de arquivos no servidor.

---

## 🧪 Bateria de Testes Automatizados

O repositório inclui a suíte de testes automatizados [tests/system-verification.js](file:///c:/Users/pc/source/rifa/tests/system-verification.js). Para executá-la:

```bash
node tests/system-verification.js
```

### Itens Validados nos Testes:
1. Existência exata de 200 bilhetes na rifa.
2. Presença das cidades de Alagoas no topo: `#1 Quebrangulo - AL`, `#2 Jacaré dos Homens - AL`, `#3 Marimbondo - AL`.
3. Padrão estrito de apresentação `Cidade - UF` com UF válida de 2 letras.
4. Valor fixo de R$ 20,00 por bilhete.
5. Existência e configuração dos 4 prêmios da rifa.
6. Fluxo de reserva com anexo de comprovante obrigatório.
7. Armazenamento binário do comprovante (`bytea`) no PostgreSQL.
8. Bloqueio de exclusão por dependência de dados.
9. Aprovação de comprovantes e transição de status para `PAGO`.
10. Sorteio de 4 prêmios garantindo **4 nomes distintos sem repetição**.
11. Preservação dos logs no módulo de auditoria.
12. Existência e permissões do perfil Superadmin e Tenant ativo.

---

Desenvolvido para máxima performance, segurança e transparência na realização de rifas online.
