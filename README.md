# Sistema de Rifa das 200 Cidades Brasileiras 🇧🇷

Sistema completo, moderno e seguro de rifa online com **200 nomes de cidades brasileiras** no formato `Cidade - UF`, desenvolvido em **Next.js (App Router)** com **TypeScript**, **Tailwind CSS**, **Prisma ORM** e preparado para hospedagem na **Vercel**.

---

## 📋 Regras de Negócio Implementadas

1. **200 Nomes de Cidades Brasileiras:** Apresentação rigorosa no formato `Nome da Cidade - UF` (ex: `São Paulo - SP`, `Rio de Janeiro - RJ`, `Belo Horizonte - MG`), distribuídas por todas as regiões e estados do Brasil.
2. **Valor do Bilhete:** R$ 20,00 por nome de cidade.
3. **Comprovante de Pagamento Obrigatório:** O nome **só pode ser marcado quando a pessoa anexar a imagem do comprovante de pagamento** (validação de formato JPEG, PNG ou WEBP, tamanho máx 5MB e armazenamento com hash seguro).
4. **4 Prêmios Configurados:**
   - 🥇 **1º Prêmio:** Moto Honda CG 160 Titan 0km ou R$ 16.000,00 no PIX
   - 🥈 **2º Prêmio:** Apple iPhone 16 Pro 256GB ou R$ 8.000,00 no PIX
   - 🥉 **3º Prêmio:** Smart TV 65" 4K UHD + Soundbar ou R$ 4.000,00 no PIX
   - 🏅 **4º Prêmio:** R$ 2.000,00 direto na conta via PIX
5. **Pagamento PIX Integrado:** Exibição da Chave PIX, nome do favorecido e botão com 1 clique para copiar a chave PIX.
6. **Sorteio Auditável:** Sorteio criptograficamente seguro entre os bilhetes que tiveram comprovante aprovado, gravando hash, data/hora e usuário responsável no log de auditoria.

---

## 🛡️ Diretrizes e Regras Técnicas Cumpridas

- **Campos Obrigatórios:** Todos os campos de preenchimento obrigatório são sinalizados com 1 único asterisco na cor vermelha (`<span className="text-red-500">*</span>`).
- **Importação Excel com Progresso:**
  - Inserções em massa de alto desempenho (`createMany` / lotes otimizados).
  - Ao selecionar o arquivo e clicar em "Importar", o modal de seleção é fechado imediatamente e é exibida na tela a **barra de progresso com percentual (%), total já importado e total a ser importado**.
- **Paginação de Listagens:** Todas as listagens administrativas utilizam paginação estritamente limitada a **30 registros por página**.
- **Exclusão Lógica e Verificação de Dependências:**
  - Aplicação obrigatória do conceito de **exclusão lógica** (`isDeleted`, `deletedAt`).
  - Nenhum registro pode ser excluído se possuir dependência de dados em outras tabelas (ex: tenants com usuários/rifas, bilhetes reservados ou pagos, prêmios já sorteados).
- **Opções como Enumeradores:** Status de bilhetes (`DISPONIVEL`, `RESERVADO`, `PAGO`, `CANCELADO`), status da rifa, ações de auditoria e perfis de usuário definidos como TypeScript / Prisma Enums.
- **Layout com Sidebar e Temas Claro / Escuro:** Sidebar responsiva e botão toggle com persistência no navegador e suporte nativo ao Tailwind `dark mode`.
- **Multitenancy & Superadmin:** Sistema multiorganização com tela exclusiva para o **Superadmin** gerenciar tenants e visualizar o histórico global de auditoria.
- **Cabeçalho Superior Direito:** Exibe o nome do usuário, menu dropdown para perfil/cadastro e, **logo abaixo do nome, a data e hora do último acesso ao sistema**.
- **Segurança Avançada:**
  - Proteção contra SQL Injection (Prisma ORM com queries parametrizadas).
  - Sanitização contra XSS e validação de esquemas via Zod.
  - Cookies de sessão com `HttpOnly`, `Secure` e `SameSite=Lax`.
  - Rate limiting contra ataques de força bruta e spam.
  - Headers HTTP de segurança (`CSP`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `HSTS`, `Permissions-Policy`).
  - Upload seguro de imagens com validação estrita de MIME type, tamanho e geração de nomes com hash aleatório.

---

## 🔑 Credenciais de Demonstração

| Perfil | E-mail | Senha |
|---|---|---|
| **Superadmin (Acesso Global)** | `superadmin@rifa.com.br` | `SuperAdmin@2026` |
| **Admin do Tenant** | `admin@rifa.com.br` | `Admin@2026` |

---

## 🚀 Como Executar Localmente

```bash
# 1. Instalar dependências
npm install

# 2. Configurar o banco de dados e aplicar migrações
npx prisma db push

# 3. Executar o semeio inicial (cria superadmin, admin, tenant, rifa, 4 prêmios e as 200 cidades)
node prisma/seed.js

# 4. Iniciar o servidor de desenvolvimento
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000) para a página pública da rifa e [http://localhost:3000/login](http://localhost:3000/login) para o painel administrativo.

---

## ☁️ Hospedagem na Vercel

O projeto foi estruturado seguindo as melhores práticas para a Vercel:
1. Conecte o repositório no dashboard da Vercel.
2. Em **Environment Variables**, adicione:
   - `JWT_SECRET`: uma chave secreta de 64 caracteres.
   - `DATABASE_URL`: URL do seu banco de dados PostgreSQL (ex: Neon, Vercel Postgres, Supabase).
   - `NEXT_PUBLIC_APP_URL`: URL do seu domínio na Vercel.
3. Para utilizar PostgreSQL na Vercel, basta alterar o `provider = "postgresql"` no arquivo `prisma/schema.prisma`.
