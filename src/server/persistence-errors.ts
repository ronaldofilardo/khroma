import { Prisma } from '@prisma/client';

/**
 * Tratamento canônico de erros de persistência (R-35).
 * Constraint única do Prisma vira conflito de negócio na borda.
 */

/** P2002: violação de constraint única (duplicidade detectada pelo banco). */
export function isUniqueConstraintError(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}

/** P2025: registro não encontrado no where condicional (corrida de estado). */
export function isRecordNotFoundError(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025';
}
