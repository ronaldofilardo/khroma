import type { prisma } from '@/lib/prisma';

/**
 * Tipo de cliente transacional do Prisma compartilhado entre kernel e módulos.
 * Extraído para arquivo folha para evitar ciclo entre `tenant-transaction.ts`
 * e `acceptance-guard.ts` / `acceptance-queries.ts`.
 */
export type TenantTransaction = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];
