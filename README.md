# Sistema de Rifa das 200 Cidades Brasileiras 🇧🇷

Sistema completo, moderno e seguro de rifa online com **200 nomes inusitados de cidades brasileiras** no formato `Cidade - UF`, desenvolvido em **Next.js (App Router)** com **TypeScript**, **Tailwind CSS**, **Prisma ORM** e preparado para hospedagem serverless na **Vercel** com banco de dados **PostgreSQL**.

---

## 📌 Guia de Orientações para o GitHub

Para o passo a passo completo de versionamento no GitHub, configuração do repositório, deploy na Vercel e instruções detalhadas, consulte o arquivo [ORIENTACOES_GITHUB.md](ORIENTACOES_GITHUB.md).

---

## 📋 Regras de Negócio e Funcionalidades

1. **200 Nomes de Cidades Brasileiras:** Apresentação rigorosa no formato `Nome da Cidade - UF`. Destaque para nomes curiosos e desconhecidos, incluindo **Quebrangulo - AL**, **Jacaré dos Homens - AL**, **Marimbondo - AL**, **Passa e Fica - RN**, **Não-Me-Toque - RS**, etc.
2. **Valor do Bilhete:** R$ 20,00 por nome de cidade.
3. **Compra de Múltiplos Nomes com Único Comprovante:**
   - O comprador pode selecionar quantos nomes desejar no grid.
   - O sistema calcula o valor total dinamicamente (`Qtd * R$ 20,00`).
   - Um único cadastro e um único comprovante PIX são enviados para todos os nomes escolhidos.
   - O administrador pode aprovar ou rejeitar todos os nomes do pedido em lote.
4. **Armazenamento de Imagens no PostgreSQL (Compatível com Vercel):**
   - Comprovantes armazenados diretamente no banco de dados em formato binário (`bytea`), garantindo persistência sem depender do disco temporário da Vercel.
5. **4 Prêmios Contemplados Distintos:**
   - 🥇 **1º Prêmio:** Moto Honda CG 160 Titan 0km ou R$ 16.000,00 no PIX
   - 🥈 **2º Prêmio:** Apple iPhone 16 Pro 256GB ou R$ 8.000,00 no PIX
   - 🥉 **3º Prêmio:** Smart TV 65" 4K UHD + Soundbar ou R$ 4.000,00 no PIX
   - 🏅 **4º Prêmio:** R$ 2.000,00 direto na conta via PIX
   - O sistema garante que **4 cidades/nomes distintos** sejam sorteados, sem repetição de contemplados.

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

## ☁️ Hospedagem na Vercel

1. Suba o código para o GitHub (veja as instruções em [ORIENTACOES_GITHUB.md](ORIENTACOES_GITHUB.md)).
2. Importe o repositório na **Vercel**.
3. Adicione as variáveis de ambiente:
   - `DATABASE_URL`: String de conexão do PostgreSQL (Neon, Supabase ou Vercel Postgres).
   - `JWT_SECRET`: Chave secreta aleatória com 64+ caracteres.
   - `NEXT_PUBLIC_APP_URL`: URL da sua aplicação na Vercel.
4. Execute `npx prisma db push` e `node prisma/seed.js` conectando-se ao banco na nuvem.
