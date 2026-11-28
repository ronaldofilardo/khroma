import { PrismaClient } from '@prisma/client';

/**
 * Cliente único por instância (R-40).
 * `DATABASE_URL` aponta ao pooler; `DIRECT_URL` serve só a migrations.
 * Proibido `new PrismaClient()` fora deste arquivo.
 *
 * TRAVA DE SEGURANÇA:
 * Em ambiente de teste (NODE_ENV === 'test'), o uso de 'khroma_db' é EXPRESSAMENTE PROIBIDO.
 * Apenas 'khroma_db_test' é permitido.
 */

function resolveDatabaseUrl(): string | undefined {
  const url = process.env.DATABASE_URL;
  if (process.env.NODE_ENV === 'test') {
    if (!url || !url.includes('khroma_db_test')) {
      throw new Error(
        'BLOQUEIO DE SEGURANÇA FATAL: O banco "khroma_db" está totalmente bloqueado para testes! Testes devem usar exclusivamente "khroma_db_test".',
      );
    }
  }
  return url;
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createPrismaClient(): PrismaClient {
  return new PrismaClient({
    datasourceUrl: resolveDatabaseUrl(),
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });
}

function resolvePrismaInstance(): PrismaClient {
  const existing = globalForPrisma.prisma;
  if (existing && 'equipmentBatch' in (existing as unknown as Record<string, unknown>)) {
    return existing;
  }
  const fresh = createPrismaClient();
  if (process.env.NODE_ENV !== 'production') {
    globalForPrisma.prisma = fresh;
  }
  return fresh;
}

export const prisma = resolvePrismaInstance();

