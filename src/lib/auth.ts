import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { NextRequest } from 'next/server';
import { UserRole } from '@/lib/types/enums';
import { prisma } from '@/lib/prisma';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'rifa-brasil-super-secret-key-2026-prod-jwt-safe'
);

export const COOKIE_NAME = 'rifa_auth_token';

export interface UserSession {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  tenantId: string | null;
  lastLoginAt: string | null;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function signToken(payload: UserSession): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(JWT_SECRET);
}

export async function verifyToken(token: string): Promise<UserSession | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return payload as unknown as UserSession;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<UserSession | null> {
  const cookieStore = cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
}

export function getSessionFromRequest(req: NextRequest): Promise<UserSession | null> {
  const token = req.cookies.get(COOKIE_NAME)?.value;
  if (!token) return Promise.resolve(null);
  return verifyToken(token);
}

export async function verifyTenantStatus(tenantId: string | null): Promise<{ allowed: boolean; error?: string }> {
  if (!tenantId) return { allowed: true };
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { id: true, name: true, status: true, isDeleted: true },
  });
  if (!tenant || tenant.isDeleted) {
    return { allowed: false, error: 'Organização não encontrada ou inativa no sistema.' };
  }
  if (tenant.status === 'SUSPENSO') {
    return { allowed: false, error: 'O cadastro desta organização está temporariamente suspenso pela administração.' };
  }
  if (tenant.status === 'INATIVO') {
    return { allowed: false, error: 'O cadastro desta organização encontra-se inativo no sistema.' };
  }
  return { allowed: true };
}
