# Guia Passo a Passo: Publicação na Vercel com Banco de Dados Neon (PostgreSQL)

Este guia fornece o passo a passo completo para publicar o sistema de rifas na **Vercel** utilizando o serviço de banco de dados gerenciado **Neon PostgreSQL Serverless**.

---

## Sumário
1. [Visão Geral da Arquitetura](#1-visão-geral-da-arquitetura)
2. [Pré-requisitos](#2-pré-requisitos)
3. [Passo 1: Criar o Banco de Dados no Neon](#passo-1-criar-o-banco-de-dados-no-neon)
4. [Passo 2: Obter a String de Conexão com Connection Pooling](#passo-2-obter-a-string-de-conexão-com-connection-pooling)
5. [Passo 3: Aplicar as Migrações e Dados Iniciais (Seed)](#passo-3-aplicar-as-migrações-e-dados-iniciais-seed)
6. [Passo 4: Preparar o Repositório no GitHub](#passo-4-preparar-o-repositório-no-github)
7. [Passo 5: Importar e Configurar o Projeto na Vercel](#passo-5-importar-e-configurar-o-projeto-na-vercel)
8. [Passo 6: Configurar as Variáveis de Ambiente](#passo-6-configurar-as-variáveis-de-ambiente)
9. [Passo 7: Realizar o Deploy e Validar em Produção](#passo-7-realizar-o-deploy-e-validar-em-produção)
10. [Dicas de Manutenção e Solução de Dúvidas Comuns](#10-dicas-de-manutenção-e-solução-de-dúvidas-comuns)

---

## 1. Visão Geral da Arquitetura

- **Frontend e Backend (API Routes)**: Hospedados na **Vercel** como aplicação Next.js 14 Serverless.
- **Banco de Dados**: **Neon PostgreSQL** (versão 16 recomendada), com escalabilidade automática e armazenamento seguro de dados.
- **Armazenamento de Imagens**: Comprovantes de pagamento armazenados diretamente no banco de dados Neon no formato binário (`bytea`), garantindo portabilidade sem custos de serviços de storage externos.
- **Conexão Prisma + Neon**: Utilização do **PgBouncer Connection Pooling** nativo do Neon (`-pooler`), essencial para ambientes Serverless da Vercel para evitar esgotamento de conexões abertas.

---

## 2. Pré-requisitos

Antes de iniciar, certifique-se de ter:
- Uma conta no [Neon](https://neon.tech) (gratuita).
- Uma conta na [Vercel](https://vercel.com) (gratuita).
- Uma conta no [GitHub](https://github.com) com o código-fonte enviado.
- [Node.js](https://nodejs.org) (versão 18.x ou 20.x LTS) instalado localmente.
- Git instalado e configurado.

---

## Passo 1: Criar o Banco de Dados no Neon

1. Acesse o console do Neon: [https://console.neon.tech](https://console.neon.tech).
2. Faça login com sua conta GitHub ou e-mail.
3. No painel principal, clique no botão **"Create Project"** (ou **"New Project"**).
4. Preencha as configurações do projeto:
   - **Name**: `rifa-app` (ou o nome de sua preferência).
   - **Postgres version**: `16` (padrão recomendado).
   - **Region**: Selecione a região mais próxima do seu público ou da região da Vercel (ex: `AWS - US East (N. Virginia) us-east-1` ou `AWS - US East (Ohio) us-east-2`).
5. Clique em **"Create Project"**.
6. O Neon criará instantaneamente o banco de dados e exibirá uma tela com as credenciais iniciais.

---

## Passo 2: Obter a String de Conexão com Connection Pooling

> [!IMPORTANT]
> Em ambientes Serverless como a Vercel, cada execução de rota pode abrir uma nova conexão. Por isso, é **fundamental** utilizar a string com **Connection Pooling** habilitada.

1. No dashboard do seu projeto no Neon, localize a seção **"Connection Details"**.
2. No menu suspenso de frameworks/linguagens, selecione **Prisma**.
3. Certifique-se de que a opção **"Pooled connection"** esteja **marcada** (habilitada).
4. O endereço do host terá o sufixo `-pooler`, por exemplo:
   ```text
   postgresql://usuario:senha@ep-exemplo-123456-pooler.us-east-1.aws.neon.tech/neondb?sslmode=require
   ```
5. Copie essa URL completa (ela será a sua `DATABASE_URL`).

---

## Passo 3: Aplicar as Migrações e Dados Iniciais (Seed)

Antes de colocar o sistema no ar na Vercel, precisamos criar as tabelas e o usuário administrador no Neon. Você pode fazer isso a partir do seu ambiente de desenvolvimento local apontando temporariamente para a URL do Neon.

### 3.1. Configurar a DATABASE_URL local temporariamente

Abra o arquivo `.env` do projeto local e atualize a variável `DATABASE_URL`:
```env
DATABASE_URL="postgresql://usuario:senha@ep-exemplo-123456-pooler.us-east-1.aws.neon.tech/neondb?sslmode=require"
```

### 3.2. Criar as tabelas no banco de dados Neon

No terminal do seu computador (dentro da pasta do projeto `rifa`), execute:

```bash
npx prisma db push
```

Esse comando criará automaticamente todas as tabelas, índices e relacionamentos (tenants, usuários, rifas, bilhetes, prêmios, auditoria, configurações) no Neon.

### 3.3. Inserir os dados iniciais (Seed)

Com o banco estruturado, execute o script de semente para cadastrar o tenant padrão e o usuário Superadmin:

```bash
node prisma/seed.js
```

Você verá a mensagem de sucesso informando que o banco foi inicializado com:
- **E-mail do Administrador**: `admin@rifa.com`
- **Senha Inicial**: `Admin@123`
- Rifa inicial de demonstração ativa.

> [!TIP]
> Após o primeiro acesso no painel administrativo, altere a senha do usuário em seu perfil.

---

## Passo 4: Preparar o Repositório no GitHub

Certifique-se de que o código está sincronizado no GitHub:

1. Verifique que o arquivo `.env` **NÃO** está sendo versionado (o `.gitignore` já protege isso por padrão).
2. Adicione os arquivos e faça o commit:
   ```bash
   git add .
   git commit -m "feat: configuracoes de responsividade e deploy vercel"
   git push origin main
   ```

---

## Passo 5: Importar e Configurar o Projeto na Vercel

1. Acesse o painel da Vercel: [https://vercel.com/dashboard](https://vercel.com/dashboard).
2. Clique no botão **"Add New..."** no canto superior direito e selecione **"Project"**.
3. Na lista de repositórios do GitHub, localize o repositório do seu projeto de rifa e clique em **"Import"**.
4. Na tela de configuração:
   - **Framework Preset**: A Vercel detectará automaticamente **Next.js**.
   - **Root Directory**: Mantenha `./` (raiz).
   - **Build and Output Settings**:
     - O arquivo [vercel.json](file:///c:/Users/pc/source/rifa/vercel.json) e o [package.json](file:///c:/Users/pc/source/rifa/package.json) já possuem o script configurado (`prisma generate && next build`). Não é necessário alterar.

---

## Passo 6: Configurar as Variáveis de Ambiente

Na mesma tela de importação na Vercel (ou em **Settings > Environment Variables** se já importou), expanda a seção **"Environment Variables"** e adicione as seguintes variáveis:

| Nome da Variável | Valor Exemplo / Instrução |
| :--- | :--- |
| `DATABASE_URL` | `postgresql://usuario:senha@ep-exemplo-123456-pooler.us-east-1.aws.neon.tech/neondb?sslmode=require` (String do Neon obtida no Passo 2) |
| `JWT_SECRET` | Uma chave longa e aleatória para assinatura dos tokens de sessão (ex: `minha_chave_super_secreta_rifa_prod_2026_xyz987`) |
| `NEXT_PUBLIC_APP_URL` | A URL que a Vercel atribuirá ao seu projeto (ex: `https://rifa-app.vercel.app`). Você pode preencher inicialmente com o domínio sugerido e ajustar após o deploy se necessário. |
| `NODE_ENV` | `production` |

> [!NOTE]
> Marque para aplicar essas variáveis a todos os ambientes: **Production**, **Preview** e **Development**.

---

## Passo 7: Realizar o Deploy e Validar em Produção

1. Clique no botão **"Deploy"**.
2. A Vercel iniciará o processo de build:
   - Instalação das dependências (`npm install`).
   - Geração dos tipos e cliente Prisma (`prisma generate`).
   - Compilação otimizada do Next.js 14 (`next build`).
3. Ao finalizar com sucesso, será exibida a mensagem **"Congratulations! You just deployed a new project to Vercel."** com a imagem de prévia da aplicação e o botão **"Continue to Dashboard"** ou **"Visit"**.
4. Clique em **"Visit"** para abrir o site no navegador.

### Checklist de Validação em Produção

- [ ] **Página Pública no Celular e Desktop**:
  - Verifique o carregamento da cartela com os nomes/números.
  - Teste a responsividade no smartphone (menu limpo, cartela com toque fácil, barra flutuante de reserva fixada no rodapé).
- [ ] **Fluxo de Reserva de Bilhetes**:
  - Selecione um ou mais nomes/números.
  - Clique em "Avançar" / "Confirmar Reserva".
  - Preencha nome, telefone, e-mail e anexe uma imagem de comprovante.
  - Confirme a reserva e verifique se o status do bilhete muda para **Pendente**.
- [ ] **Acesso ao Painel Administrativo**:
  - Acesse a rota `/login`.
  - Entre com o e-mail `admin@rifa.com` e senha `Admin@123`.
  - Verifique o cabeçalho superior direito:
    - Nome do usuário logado.
    - Menu de perfil/sair.
    - Data e hora do último acesso logo abaixo do nome.
  - Verifique o menu hamburguer móvel no celular.
- [ ] **Aprovação do Comprovante**:
  - Vá em **Bilhetes** no menu lateral.
  - Visualize o comprovante armazenado no Neon.
  - Clique em **Aprovar** e confira a atualização para status **Pago**.
- [ ] **Criação de Novas Rifas**:
  - Vá em **Rifas > Nova Rifa**.
  - Selecione quantidades (100, 200, 300, 400 ou 500).
  - Teste temas como "Nomes diferentes de cidades do Brasil" (catálogo com 500 cidades) ou "Números sequenciais".
  - Defina prêmios e crie a rifa.
- [ ] **Sorteio Auditado**:
  - Realize o sorteio dos prêmios cadastrados com a animação de confetes e registro no log de auditoria.

---

## 10. Dicas de Manutenção e Solução de Dúvidas Comuns

### 1. Como atualizar o banco no Neon após alterar o `schema.prisma`?
Se você adicionar novas colunas ou tabelas no futuro:
1. No seu computador com a `DATABASE_URL` do Neon apontada no `.env`:
   ```bash
   npx prisma db push
   ```
2. Faça commit e push no GitHub; a Vercel executará o `prisma generate` no deploy automaticamente.

### 2. O que fazer se a conexão com o banco ficar lenta ou esgotar limites?
- Certifique-se sempre de estar utilizando a URL com `-pooler` (Connection Pooling do Neon).
- O Neon escala o compute para 0 quando inativo para economizar recursos. Na primeira requisição após inatividade (cold start), pode levar cerca de 1 a 2 segundos para inicializar.

### 3. Limite de tamanho de upload de comprovantes
- O upload de comprovantes é comprimido e validado para garantir rapidez e segurança. O Next.js Serverless na Vercel suporta payloads de até 4.5 MB por requisição de API, o que é mais do que suficiente para fotos de comprovantes bancários (geralmente entre 100 KB e 1 MB).

### 4. Domínio Personalizado
Se desejar usar seu próprio domínio (ex: `www.minharifa.com.br`):
1. No dashboard da Vercel, acesse seu projeto > **Settings** > **Domains**.
2. Digite seu domínio e siga as instruções para configurar os apontamentos DNS (CNAME / Registro A) no seu provedor de domínio (ex: Registro.br, Cloudflare, GoDaddy).
3. A Vercel gera o certificado SSL (HTTPS) de forma automática e gratuita.
