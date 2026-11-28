# Sistema de Rifa das 200 Cidades Brasileiras 🇧🇷

Sistema completo, moderno e seguro de rifa online com **200 nomes inusitados de cidades brasileiras** no formato `Cidade - UF`, desenvolvido em **Next.js (App Router)** com **TypeScript**, **Tailwind CSS**, **Prisma ORM** e preparado para hospedagem serverless na **Vercel** com banco de dados **PostgreSQL**.

---

## 📌 Guia de Orientações para o GitHub

Para o passo a passo completo de versionamento no GitHub, configuração do repositório, deploy na Vercel e instruções detalhadas, consulte o arquivo [ORIENTACOES_GITHUB.md](ORIENTACOES_GITHUB.md).

---

## 📋 Regras de Negócio e Funcionalidades

1. **Criação de Novas Rifas Personalizadas (`/admin/rifas`):**
   - **Quantidades Permitidas:** Escolha entre **100, 200, 300, 400 ou 500** bilhetes.
   - **Formato:** Opção de bilhetes por **Nomes Temáticos** ou **Números Sequenciais** (gerados de 1 até a quantidade selecionada, ex: `Nº 001`, `Nº 002`... `Nº 500`).
   - **Catálogos Pré-definidos (500 itens únicos cada):**
     1. `"Nomes de pessoas"` (500 nomes populares e tradicionais brasileiros).
     2. `"Nomes de Cidade do Brasil"` (500 principais municípios de todos os estados + DF).
     3. `"Nomes de carros"` (500 modelos clássicos, esportivos e modernos no Brasil).
     4. `"Nomes diferentes de cidades do Brasil"` (500 cidades curiosas, engraçadas e inusitadas, preservando Quebrangulo - AL, Jacaré dos Homens - AL, Marimbondo - AL no topo).
     5. `"Nomes de animais"` (500 espécies da fauna brasileira e mundial).
     6. `"Nomes de pássaros"` (500 aves e pássaros da nossa rica avifauna).
     7. `"Nomes povos indígenas brasileiros"` (500 etnias e povos indígenas originários).
   - **Quantidade Configurável de Prêmios:** O criador define quantos prêmios a rifa terá (de 1 a 10 prêmios) com títulos e descrições individuais.
   - **Valor do Bilhete:** Preço customizável por bilhete (padrão R$ 20,00).

2. **Compra de Múltiplos Nomes com Único Comprovante:**
   - O comprador pode selecionar quantos nomes/números desejar no grid com carrinho flutuante dinâmico.
   - Um único cadastro e um único comprovante PIX são enviados para todos os nomes escolhidos (`purchaseGroupId`).
   - O administrador pode aprovar ou rejeitar todos os nomes do pedido em lote.

3. **Armazenamento de Imagens no PostgreSQL (Compatível com Vercel):**
   - Comprovantes armazenados diretamente no banco de dados em formato binário (`bytea`), garantindo persistência sem depender do disco temporário da Vercel.

4. **Sorteio Seguro com Nomes Contemplados Distintos:**
   - O algoritmo de sorteio garante que cada prêmio da rifa contemple um ganhador diferente, sem repetição de bilhetes.

---

## 🛡️ Diretrizes e Regras Técnicas Cumpridas

- **Campos Obrigatórios:** Todos os campos obrigatórios são sinalizados com 1 único asterisco vermelho (`<span className="text-red-500">*</span>`).
- **Exclusão Lógica e Dependência:** Aplicado o conceito de exclusão lógica (`deletedAt`). Dados com dependências em outras tabelas não podem ser excluídos.
- **Paginação:** Todas as listagens administrativas utilizam paginação limitada a **30 registros por página**.
- **Importação Excel em Massa com Progresso:**
  - Inserções em massa de alto desempenho (`createMany`).
  - Ao clicar em "Importar", o modal é fechado imediatamente e é exibida a **barra de progresso com percentual, registros importados e total**.
- **Opções como Enumeradores:** Todos os status e tipos modelados como Enums no TypeScript e Prisma.
- **Layout com Sidebar e Temas Claro / Escuro:** Sidebar retrátil e alternância de temas claro/escuro com persistência local.
- **Multitenancy & Superadmin:** Sistema multitenant com módulo de auditoria completo e tela exclusiva para o **Superadmin** (`/admin/auditoria` e `/admin/tenants`).
- **Cabeçalho com Perfil e Último Acesso:** No canto superior direito exibe o nome do usuário, menu de perfil e **a data e hora do último acesso ao sistema logo abaixo do nome**.
- **Práticas de Segurança:** Prepared statements (Prisma ORM), sanitização XSS, cookies `HttpOnly`, `Secure` e `SameSite=Lax`, proteção contra força bruta, rate limiting e cabeçalhos HTTP de segurança (`CSP`, `HSTS`, `nosniff`, `SAMEORIGIN`).

---

## 🔑 Credenciais de Demonstração

| Perfil | E-mail | Senha Padrão | Escopo de Acesso |
|---|---|---|---|
| **Superadmin (Acesso Global)** | `superadmin@rifa.com.br` | `SuperAdmin@2026` | Painel global, auditoria completa e gestão de tenants |
| **Admin do Tenant** | `admin@rifa.com.br` | `Admin@2026` | Gestão de bilhetes, aprovação em lote e sorteio dos 4 prêmios |

---

## 🚀 Como Executar Localmente

```bash
# 1. Instalar as dependências
npm install

# 2. Configurar o arquivo de variáveis de ambiente
cp .env.example .env

# 3. Aplicar o esquema ao banco de dados PostgreSQL
npx prisma db push

# 4. Executar o semeio inicial (popula as 200 cidades, 4 prêmios, tenant e usuários)
node prisma/seed.js

# 5. Executar os testes automatizados
node tests/system-verification.js

# 6. Iniciar o servidor de desenvolvimento
npm run dev
```

* **Aplicação Pública:** [http://localhost:3000](http://localhost:3000)
* **Painel Administrativo:** [http://localhost:3000/login](http://localhost:3000/login)

---

## ☁️ Hospedagem na Vercel com Banco Neon

Para o guia detalhado passo a passo de publicação na **Vercel** com banco **Neon PostgreSQL Serverless**, consulte o arquivo completo:
👉 **[GUIA_VERCEL_NEON.md](GUIA_VERCEL_NEON.md)**

1. Suba o código para o GitHub (veja as instruções em [ORIENTACOES_GITHUB.md](ORIENTACOES_GITHUB.md)).
2. Crie o banco no [Neon](https://neon.tech) com connection pooling (`-pooler`).
3. Importe o repositório na **Vercel**.
4. Adicione as variáveis de ambiente:
   - `DATABASE_URL`: String de conexão do Neon com `-pooler` e `?sslmode=require`.
   - `JWT_SECRET`: Chave secreta aleatória com 64+ caracteres.
   - `NEXT_PUBLIC_APP_URL`: URL da sua aplicação na Vercel.
5. Execute `npx prisma db push` e `node prisma/seed.js` conectando-se ao banco Neon.
