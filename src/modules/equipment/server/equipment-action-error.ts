import { ValidationError } from '@/server/errors';
import { isUniqueConstraintError } from '@/server/persistence-errors';

function isInternalPrismaError(error: Error): boolean {
  if (error.name.startsWith('PrismaClient')) return true;
  const code = (error as { code?: unknown }).code;
  if (typeof code === 'string' && /^P\d{4}$/.test(code)) return true;
  return /prisma\.|Unique constraint|Foreign key constraint|invocation:/i.test(error.message);
}

export function formatEquipmentActionError(error: unknown, fallbackMessage: string): string {
  if (isUniqueConstraintError(error)) {
    return 'Registro duplicado ou conflito de dados. Atualize a tela e tente novamente.';
  }
  if (error instanceof Error) {
    const code = (error as { code?: unknown }).code;
    if (code === 'P2002') {
      return 'Registro duplicado ou conflito de dados. Atualize a tela e tente novamente.';
    }
    if (isInternalPrismaError(error)) {
      return fallbackMessage;
    }
    return error.message;
  }
  return fallbackMessage;
}

export function safeParseJsonArray(raw: string, errorMessage: string): unknown {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw new ValidationError(errorMessage);
    return parsed;
  } catch {
    throw new ValidationError(errorMessage);
  }
}
