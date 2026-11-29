import crypto from 'crypto';

/**
 * Gera um slug aleatório, curto e amigável para compartilhamento de rifas
 * Exemplo: rc-a7f9c2d1 (8 caracteres hexadecimais aleatórios com prefixo rc-)
 */
export function generateRandomSlug(): string {
  const randomHex = crypto.randomBytes(4).toString('hex');
  return `rc-${randomHex}`;
}
