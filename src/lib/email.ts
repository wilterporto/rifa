/**
 * Módulo de Envio de E-mails Transacionais e Recibos (Zero Dependência Externa)
 * Utiliza sockets TLS/TCP nativos do Node.js (tls / net) para conectar ao servidor SMTP
 * configurado pelo tenant, com suporte a autenticação AUTH LOGIN e e-mails formatados em HTML.
 */

import tls from 'tls';
import net from 'net';
import { logAudit } from '@/lib/audit';
import { AuditAction } from '@/lib/types/enums';

export interface SmtpConfig {
  host: string;
  port: number;
  user?: string | null;
  pass?: string | null;
  from?: string | null;
  secure?: boolean;
}

export interface SendReceiptEmailParams {
  tenantId?: string | null;
  smtpConfig?: SmtpConfig | null;
  to: string;
  buyerName: string;
  buyerPhone: string;
  totalTickets: number;
  totalAmount: number;
  ticketNames: string[];
  purchaseGroupId: string;
  rifaTitle: string;
  reservedAt: Date;
  receiptUrl?: string;
  pixKey?: string;
  pixName?: string;
}

/**
 * Envia comando e aguarda resposta do servidor SMTP
 */
function sendSmtpCommand(
  socket: net.Socket | tls.TLSSocket,
  command: string,
  expectedCodes: string[]
): Promise<string> {
  return new Promise((resolve, reject) => {
    let timeoutId: NodeJS.Timeout;

    const onData = (data: Buffer) => {
      clearTimeout(timeoutId);
      const response = data.toString('utf-8');
      const code = response.substring(0, 3);

      if (expectedCodes.includes(code)) {
        cleanup();
        resolve(response);
      } else {
        cleanup();
        reject(new Error(`Erro SMTP [${code}]: ${response.trim()}`));
      }
    };

    const onError = (err: Error) => {
      cleanup();
      reject(err);
    };

    const cleanup = () => {
      socket.off('data', onData);
      socket.off('error', onError);
    };

    timeoutId = setTimeout(() => {
      cleanup();
      reject(new Error('Tempo limite excedido (timeout) ao comunicar com o servidor SMTP.'));
    }, 12000);

    socket.on('data', onData);
    socket.on('error', onError);
    socket.write(command + '\r\n');
  });
}

/**
 * Envio de e-mail via SMTP direto
 */
export async function sendRawSmtpEmail({
  config,
  to,
  subject,
  html,
}: {
  config: SmtpConfig;
  to: string;
  subject: string;
  html: string;
}): Promise<{ success: boolean; error?: string }> {
  return new Promise((resolve) => {
    try {
      const port = config.port || (config.secure ? 465 : 587);
      const host = config.host;
      const isDirectTls = port === 465 || Boolean(config.secure && port !== 587);

      const connectSocket = () => {
        if (isDirectTls) {
          return tls.connect({ host, port, rejectUnauthorized: false });
        } else {
          return net.connect({ host, port });
        }
      };

      const socket = connectSocket();

      socket.once('error', (err) => {
        resolve({ success: false, error: `Falha na conexão SMTP (${host}:${port}): ${err.message}` });
      });

      socket.once('data', async (initialData) => {
        try {
          const banner = initialData.toString('utf-8');
          if (!banner.startsWith('220')) {
            socket.end();
            return resolve({ success: false, error: `Resposta inicial inválida do SMTP: ${banner.trim()}` });
          }

          // 1. EHLO
          await sendSmtpCommand(socket, 'EHLO localhost', ['250']);

          // 2. Autenticação (se houver credenciais configuradas)
          if (config.user && config.pass) {
            await sendSmtpCommand(socket, 'AUTH LOGIN', ['334']);
            await sendSmtpCommand(socket, Buffer.from(config.user).toString('base64'), ['334']);
            await sendSmtpCommand(socket, Buffer.from(config.pass).toString('base64'), ['235']);
          }

          // 3. MAIL FROM & RCPT TO
          const fromEmail = config.from?.includes('<')
            ? config.from.match(/<([^>]+)>/)?.[1] || config.user || 'no-reply@rifa.com'
            : config.from || config.user || 'no-reply@rifa.com';

          await sendSmtpCommand(socket, `MAIL FROM:<${fromEmail}>`, ['250']);
          await sendSmtpCommand(socket, `RCPT TO:<${to}>`, ['250', '251']);

          // 4. DATA
          await sendSmtpCommand(socket, 'DATA', ['354']);

          // 5. Montagem do payload MIME
          const messageId = `<${Date.now()}.${Math.random().toString(36).substring(2)}@${host}>`;
          const emailDate = new Date().toUTCString();

          const messageHeaders = [
            `From: ${config.from || fromEmail}`,
            `To: ${to}`,
            `Subject: =?UTF-8?B?${Buffer.from(subject, 'utf-8').toString('base64')}?=`,
            `Date: ${emailDate}`,
            `Message-ID: ${messageId}`,
            'MIME-Version: 1.0',
            'Content-Type: text/html; charset=UTF-8',
            'Content-Transfer-Encoding: base64',
            '',
            Buffer.from(html, 'utf-8').toString('base64'),
            '.',
          ].join('\r\n');

          await sendSmtpCommand(socket, messageHeaders, ['250']);
          await sendSmtpCommand(socket, 'QUIT', ['221']);
          socket.end();

          resolve({ success: true });
        } catch (stepErr: any) {
          socket.destroy();
          resolve({ success: false, error: stepErr.message || 'Erro durante a sessão SMTP.' });
        }
      });
    } catch (e: any) {
      resolve({ success: false, error: e.message || 'Exceção geral no envio SMTP.' });
    }
  });
}

/**
 * Gera e despacha o recibo oficial de compra/reserva para o e-mail do participante
 */
export async function sendReceiptEmail(params: SendReceiptEmailParams): Promise<{
  attempted: boolean;
  sent: boolean;
  message?: string;
  error?: string;
}> {
  const {
    tenantId,
    smtpConfig,
    to,
    buyerName,
    buyerPhone,
    totalTickets,
    totalAmount,
    ticketNames,
    purchaseGroupId,
    rifaTitle,
    reservedAt,
    receiptUrl,
    pixKey,
    pixName,
  } = params;

  if (!to || !to.includes('@')) {
    return { attempted: false, sent: false, message: 'E-mail não fornecido ou inválido.' };
  }

  // Se o tenant não configurou servidor SMTP ainda
  if (!smtpConfig || !smtpConfig.host) {
    if (tenantId) {
      await logAudit({
        tenantId,
        action: AuditAction.RESERVA_BILHETE,
        entity: 'Bilhete',
        entityId: purchaseGroupId,
        details: {
          aviso: 'Participante solicitou recibo por e-mail, mas o servidor SMTP da organização ainda não está configurado.',
          emailDestino: to,
        },
      });
    }

    return {
      attempted: false,
      sent: false,
      message: 'O recibo está disponível para download imediato. O servidor de envio de e-mails do organizador ainda não foi configurado.',
    };
  }

  const protocolId = `GRP-${purchaseGroupId.substring(0, 8).toUpperCase()}`;
  const formattedDate = new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'long',
    timeStyle: 'medium',
  }).format(reservedAt);

  const formattedAmount = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(totalAmount);

  // Template HTML do Recibo de Transparência
  const html = `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; color: #1e293b; margin: 0; padding: 24px; }
    .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 20px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05); }
    .header { background: linear-gradient(135deg, #059669, #0d9488); padding: 32px 24px; color: #ffffff; text-align: center; }
    .header h1 { margin: 0 0 8px 0; font-size: 24px; font-weight: 900; letter-spacing: -0.5px; }
    .badge { display: inline-block; background: rgba(255, 255, 255, 0.2); padding: 6px 14px; border-radius: 9999px; font-size: 12px; font-weight: 700; text-transform: uppercase; }
    .content { padding: 32px 24px; }
    .card { background: #f8fafc; border-radius: 14px; padding: 18px; border: 1px solid #e2e8f0; margin-bottom: 20px; }
    .card-title { font-size: 12px; font-weight: 800; text-transform: uppercase; color: #64748b; letter-spacing: 0.5px; margin-bottom: 10px; }
    .item-row { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px dashed #e2e8f0; font-size: 14px; }
    .item-row:last-child { border-bottom: none; }
    .total-row { font-size: 18px; font-weight: 900; color: #059669; padding-top: 10px; border-top: 2px solid #e2e8f0; }
    .tickets-list { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
    .ticket-chip { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; padding: 6px 12px; border-radius: 8px; font-size: 13px; font-weight: 700; }
    .btn { display: inline-block; background: #059669; color: #ffffff; text-decoration: none; padding: 14px 28px; border-radius: 12px; font-weight: 800; font-size: 14px; text-align: center; margin-top: 10px; }
    .footer { text-align: center; padding: 24px; font-size: 11px; color: #94a3b8; border-top: 1px solid #f1f5f9; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="badge">Recibo Oficial de Transparência</div>
      <h1>${rifaTitle}</h1>
      <p style="margin: 0; font-size: 14px; opacity: 0.9;">Comprovante de Reserva de Bilhetes</p>
    </div>

    <div class="content">
      <p style="font-size: 15px; line-height: 1.5; margin-top: 0;">
        Olá, <strong>${buyerName}</strong>! Sua reserva foi registrada no sistema oficial e o comprovante já está anexado para validação pelo organizador.
      </p>

      <div class="card">
        <div class="card-title">Resumo da Reserva</div>
        <div class="item-row">
          <span>Protocolo Oficial:</span>
          <strong>#${protocolId}</strong>
        </div>
        <div class="item-row">
          <span>Data e Hora:</span>
          <span>${formattedDate}</span>
        </div>
        <div class="item-row">
          <span>Participante:</span>
          <span>${buyerName}</span>
        </div>
        <div class="item-row">
          <span>Telefone / WhatsApp:</span>
          <span>${buyerPhone}</span>
        </div>
        <div class="item-row">
          <span>Quantidade Escolhida:</span>
          <strong>${totalTickets} bilhete(s)</strong>
        </div>
        <div class="item-row total-row">
          <span>Valor Total Pago:</span>
          <span>${formattedAmount}</span>
        </div>
      </div>

      <div class="card">
        <div class="card-title">Nomes / Números Reservados (${totalTickets})</div>
        <div class="tickets-list">
          ${ticketNames.map((name) => `<span class="ticket-chip">${name}</span>`).join(' ')}
        </div>
      </div>

      ${
        pixKey
          ? `
      <div class="card">
        <div class="card-title">Dados de Pagamento PIX</div>
        <div class="item-row">
          <span>Chave PIX:</span>
          <span style="font-family: monospace; font-weight: bold;">${pixKey}</span>
        </div>
        ${pixName ? `<div class="item-row"><span>Beneficiário:</span><span>${pixName}</span></div>` : ''}
      </div>`
          : ''
      }

      <div style="text-align: center; margin-top: 24px;">
        ${
          receiptUrl
            ? `<a href="${receiptUrl}" class="btn" target="_blank">Acessar e Baixar Comprovante Completo</a>`
            : ''
        }
      </div>
    </div>

    <div class="footer">
      Este é um recibo oficial gerado automaticamente pelo Sistema de Rifas das Cidades Brasileiras.<br>
      Identificador de Segurança: ${purchaseGroupId}
    </div>
  </div>
</body>
</html>
  `.trim();

  const result = await sendRawSmtpEmail({
    config: smtpConfig,
    to,
    subject: `Recibo Oficial de Reserva - ${rifaTitle} (#${protocolId})`,
    html,
  });

  return {
    attempted: true,
    sent: result.success,
    error: result.error,
    message: result.success
      ? 'Recibo enviado com sucesso para o seu e-mail!'
      : `Não foi possível entregar o e-mail: ${result.error}`,
  };
}
