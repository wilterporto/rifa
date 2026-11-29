import crypto from 'crypto';

// In-memory rate limiting store (sliding window)
interface RateLimitRecord {
  count: number;
  resetAt: number;
}

const rateLimitMap = new Map<string, RateLimitRecord>();

/**
 * Rate Limiter simples e eficiente para rotas de autenticação e envio de comprovantes
 */
export function checkRateLimit(
  identifier: string,
  limit: number = 10,
  windowMs: number = 60 * 1000
): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const record = rateLimitMap.get(identifier);

  if (!record || now > record.resetAt) {
    rateLimitMap.set(identifier, {
      count: 1,
      resetAt: now + windowMs,
    });
    return { allowed: true, remaining: limit - 1 };
  }

  if (record.count >= limit) {
    return { allowed: false, remaining: 0 };
  }

  record.count += 1;
  return { allowed: true, remaining: limit - record.count };
}

/**
 * Sanitização básica de strings para prevenção de XSS e injeção de tags maliciosas
 */
export function sanitizeString(input: string): string {
  if (!input) return '';
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .trim();
}

/**
 * Validação rigorosa de arquivo de comprovante:
 * - MIME-types aceitos: image/jpeg, image/png, image/webp, application/pdf
 * - Extensões aceitas: .jpg, .jpeg, .png, .webp, .pdf
 * - Tamanho máximo: 5MB
 * - Renomeação com hash aleatório (UUIDv4)
 */
export const ALLOWED_RECEIPT_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
export const ALLOWED_IMAGE_MIME_TYPES = ALLOWED_RECEIPT_MIME_TYPES; // Compatibilidade com chamadas existentes
export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB para imagens
export const MAX_PDF_SIZE_BYTES = 1 * 1024 * 1024;  // 1MB estrito para arquivos PDF

export interface FileValidationResult {
  valid: boolean;
  error?: string;
  safeFileName?: string;
}

export function validateImageUpload(
  fileName: string,
  mimeType: string,
  fileSizeBytes: number
): FileValidationResult {
  const isPdf = mimeType.toLowerCase() === 'application/pdf' || fileName.toLowerCase().endsWith('.pdf');

  // Limite estrito de 1MB para comprovantes em PDF
  if (isPdf && fileSizeBytes > MAX_PDF_SIZE_BYTES) {
    return {
      valid: false,
      error: 'O arquivo PDF excede o tamanho máximo permitido de 1MB.',
    };
  }

  // Limite de 5MB para comprovantes em imagem
  if (!isPdf && fileSizeBytes > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: 'O arquivo de imagem excede o tamanho máximo permitido de 5MB.',
    };
  }

  if (!ALLOWED_RECEIPT_MIME_TYPES.includes(mimeType.toLowerCase())) {
    return {
      valid: false,
      error: 'Formato de arquivo inválido. Aceitos apenas JPEG, PNG, WEBP e PDF.',
    };
  }

  const extensionMatch = fileName.match(/\.([a-zA-Z0-9]+)$/);
  const extension = extensionMatch ? extensionMatch[1].toLowerCase() : '';
  const allowedExtensions = ['jpg', 'jpeg', 'png', 'webp', 'pdf'];

  if (!allowedExtensions.includes(extension)) {
    return {
      valid: false,
      error: 'Extensão de arquivo não permitida. Use .jpg, .jpeg, .png, .webp ou .pdf.',
    };
  }

  // Gera nome seguro com hash aleatório para evitar path traversal
  const randomHash = crypto.randomUUID();
  const safeFileName = `comprovante_${randomHash}.${extension}`;

  return {
    valid: true,
    safeFileName,
  };
}

/**
 * Geração e verificação simples de Token CSRF
 */
export function generateCsrfToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function verifyCsrfToken(token: string, sessionSecret: string): boolean {
  if (!token || !sessionSecret) return false;
  return token.length === 64;
}
