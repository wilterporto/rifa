# 📖 Manual de Orientação do Administrador do Tenant — RifaCloud

Bem-vindo ao **RifaCloud**, a plataforma inteligente e segura para gestão de rifas digitais multitenant.

Este manual foi elaborado para orientar os administradores de organizações e instituições sobre todas as funcionalidades da plataforma, desde os primeiros passos até a realização dos sorteios oficiais com máxima transparência.

---

## 📑 Sumário

1. [Primeiros Passos & Painel do Tenant](#1-primeiros-passos--painel-do-tenant)
2. [Criação & Configuração de Rifas](#2-criação--configuração-de-rifas)
3. [Gestão de Bilhetes, Pedidos & Comprovantes](#3-gestão-de-bilhetes-pedidos--comprovantes)
4. [Importação em Massa via Planilha Excel](#4-importação-em-massa-via-planilha-excel)
5. [Sala de Sorteios & Transparência](#5-sala-de-sorteios--transparência)
6. [E-mails & Configuração do Servidor SMTP](#6-e-mails--configuração-do-servidor-smtp)
7. [Diretrizes de Segurança & Perguntas Frequentes](#7-diretrizes-de-segurança--perguntas-frequentes)

---

## 1. Primeiros Passos & Painel do Tenant

### 1.1. Login e Acesso ao Sistema
* O seu login é fornecido pela governança da plataforma no momento da criação da sua organização.
* Para acessar, acesse a rota `/login` com seu **E-mail** e **Senha**.
* A autenticação utiliza tokens criptografados (JWT) em cookies seguros (`HttpOnly`, `Secure` e `SameSite=Lax`) com proteção automática contra ataques de força bruta.

### 1.2. Painel Administrativo Exclusivo
* **Isolamento Multitenant:** Sua instituição possui acesso exclusivo e estritamente isolado aos seus dados. Você gerencia unicamente as suas rifas, bilhetes e participantes.
* **Canto Superior Direito:** Exibe seu nome, foto/avatar e a data/hora exata do seu **último acesso** no sistema para controle e auditoria.
* **Temas Claro e Escuro:** Você pode alternar o tema do sistema a qualquer momento pelo botão de tema no topo da tela.

---

## 2. Criação & Configuração de Rifas

Na rota `/admin/rifas`, clique no botão **Nova Rifa** para cadastrar uma campanha.

### 2.1. Passo a Passo do Cadastro
1. **Informações Básicas:**
   - **Título da Rifa <span style="color:red">*</span>**: Nome oficial da campanha (ex: *Grande Rifa Beneficente de Fim de Ano*).
   - **Descrição**: Informações explicativas sobre a causa, regras e datas.
   - **Valor por Bilhete <span style="color:red">*</span>**: Preço unitário de cada bilhete (ex: R$ 20,00).

2. **Quantidade e Formato dos Bilhetes:**
   - **Quantidade <span style="color:red">*</span>**: Selecione uma das opções pré-definidas da plataforma: **100, 200, 300, 400 ou 500 bilhetes**.
   - **Tipo de Bilhete**:
     - **Nomes Temáticos**: Escolha catálogos pré-configurados como *Cidades Diferentes do Brasil*, *Nomes de Pessoas*, *Carros*, *Animais*, *Pássaros* ou *Povos Indígenas*.
     - **Números Sequenciais**: Bilhetes numerados ordenadamente (ex: *Nº 001 a Nº 200*).

3. **Configuração de Recebimento PIX:**
   - **Tipo de Chave <span style="color:red">*</span>**: CPF, CNPJ, E-mail, Telefone ou Chave Aleatória.
   - **Chave PIX <span style="color:red">*</span>**: Chave oficial onde os participantes enviarão o pagamento.
   - **Nome do Titular e Cidade <span style="color:red">*</span>**: Dados para validação e geração do QR Code dinâmico no padrão BACEN.

4. **Percentual Mínimo de Vendas para Sorteio <span style="color:red">*</span>:**
   - Defina a meta mínima percentual de vendas (ex: **80%**) necessária para a realização do sorteio.
   - Caso a meta não seja atingida, o sistema bloqueia preventivamente o sorteio até o alcance da porcentagem ou readequação.

5. **Cadastro de Prêmios:**
   - Cadastre o 1º, 2º, 3º, 4º prêmios etc., incluindo título, descrição e imagem demonstrativa.

### 2.2. Divulgação e Link Compartilhável
* Cada rifa criada possui um **slug aleatório exclusivo** (ex: `rc-a31b4486`).
* O link público no formato `https://seusite.com/r/rc-xxxxxxxx` é o endereço que você deve compartilhar com os compradores nas redes sociais e WhatsApp.

---

## 3. Gestão de Bilhetes, Pedidos & Comprovantes

Na rota `/admin/bilhetes`, você acompanha em tempo real todos os bilhetes e reservas efetuadas.

### 3.1. Compra de Múltiplos Nomes com 1 Único Comprovante
* O participante pode selecionar diversos nomes em um mesmo pedido.
* O sistema agrupa a compra sob um identificador único (`purchaseGroupId`).
* O comprador efetua uma única transferência PIX com o valor total e anexa um único comprovante.
* No painel, você pode **aprovar ou rejeitar todos os nomes do participante simultaneamente** com 1 clique.

### 3.2. Formatos de Comprovantes Suportados
* **Imagens (JPG, PNG, WEBP):** As imagens são automaticamente compactadas no navegador do participante antes do upload, garantindo carregamento instantâneo sem lentidão.
* **Documentos em PDF (Até 1MB):** O participante pode anexar o comprovante em PDF gerado pelo aplicativo bancário. O sistema conta com visualizador integrado em alta resolução.

### 3.3. Emissão de Recibo Oficial com Hash SHA-256
* Ao aprovar o bilhete, o status é alterado para **PAGO**.
* Um **Recibo Oficial de Transparência** é gerado com assinatura criptográfica SHA-256 e QR Code de autenticidade, podendo ser impresso ou consultado publicamente em `/recibo/[id]`.

---

## 4. Importação em Massa via Planilha Excel

Na rota `/admin/importar`, você pode carregar listas de cidades ou nomes através de planilhas Excel.

### 4.1. Estrutura da Planilha
A planilha deve estar no formato `.xlsx` ou `.xls` contendo as seguintes colunas na primeira linha:
* `Numero`: Número de ordem do bilhete (1, 2, 3...)
* `Cidade`: Nome do bilhete ou município (ex: *Quebrangulo*)
* `UF`: Sigla do estado com 2 letras (ex: *AL*)

### 4.2. Processo Otimizado com Barra de Progresso
* Ao selecionar a planilha e clicar no botão **Importar**:
  1. O modal de seleção é fechado imediatamente.
  2. Uma **barra de progresso em tempo real** é exibida com percentual de conclusão.
  3. Você acompanha o **total de registros já gravados** e o **total a ser importado**.
  4. As inserções são realizadas em lote (*Bulk Insert*), garantindo máxima velocidade de gravação no banco de dados.

---

## 5. Sala de Sorteios & Transparência

Na rota `/admin/sorteio`, você conduz os sorteios oficiais da sua rifa.

### 5.1. Regras do Sorteio
1. **Verificação de Meta Mínima de Vendas:**
   - O sorteio permanece bloqueado caso a porcentagem mínima de vendas configurada não tenha sido atingida.
2. **Contemplados Distintos Obrigatórios:**
   - O algoritmo do RifaCloud assegura matematicamente que cada prêmio seja atribuído a um ganhador diferente, sem repetição de bilhetes.
3. **Modos de Sorteio:**
   - **Sorteio Individual:** Sorteia prêmio por prêmio com roleta visual animada.
   - **Sortear Todos os Prêmios:** Executa a apuração de todos os prêmios de uma vez mediante confirmação em modal seguro do sistema.
4. **Divulgação Automática:**
   - Logo após o sorteio, a página pública da rifa atualiza os ganhadores com nome e cidade contemplada para consulta pública imediata.

---

## 6. E-mails & Configuração do Servidor SMTP

Na rota `/admin/perfil`, você configura o envio de comprovantes por e-mail aos participantes.

### 6.1. Configuração do Servidor da sua Instituição
1. Preencha os dados do servidor SMTP da sua organização:
   - **Servidor SMTP**: ex. `smtp.suaorganizacao.com.br`
   - **Porta SMTP**: geralmente `587` (TLS) ou `465` (SSL)
   - **Usuário SMTP**: seu e-mail institucional
   - **Senha SMTP**: senha ou app password do e-mail
   - **Remetente Oficial**: ex. *Rifas Beneficentes <contato@suaorganizacao.com.br>*
2. Clique em **Testar Conexão SMTP** para validar a comunicação antes de salvar.
3. Salve as alterações. Os participantes que marcarem a opção de receber o recibo por e-mail serão notificados automaticamente assim que você aprovar o pagamento.

---

## 7. Diretrizes de Segurança & Perguntas Frequentes

* **Regra de Exclusão por Dependência:**
  - Registros cadastrados que possuam dependências ativas em outras tabelas (como rifas com bilhetes ou bilhetes com compradores) **não podem ser excluídos**. Se um pedido foi feito incorretamente, utilize a ação de **Rejeitar** para liberar os números.
* **Exclusão Lógica e Auditoria:**
  - O sistema nunca apaga dados de forma irreversível. Aplica-se sempre a exclusão lógica (*Soft Delete*), mantendo o histórico de data, hora e responsável no módulo de auditoria.
* **Paginação Padrão:**
  - Todas as listagens do sistema são paginadas limitadas a **30 registros por página** para garantir leveza e navegação fluida em qualquer conexão.
* **Campos Obrigatórios:**
  - Todos os campos obrigatórios da plataforma são sinalizados com 1 único asterisco vermelho: `<span style="color:red">*</span>`.
