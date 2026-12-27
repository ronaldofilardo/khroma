'use server';

import { z } from 'zod';
import { getCachedSession } from '@/server/authenticate';
import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError } from '@/server/errors';
import { getExecutiveDashboardData } from './executive-dashboard-service';
import type { ExecutiveDashboardData } from './executive-dashboard-types';

const periodSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Período inválido (use AAAA-MM).');

export type ExecutiveDashboardActionResult =
  | { readonly success: true; readonly data: ExecutiveDashboardData }
  | { readonly success: false; readonly error: string };

export async function loadExecutiveDashboardAction(
  rawPeriod: string,
): Promise<ExecutiveDashboardActionResult> {
  const parsed = periodSchema.safeParse(rawPeriod);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? 'Período inválido.' };
  }

  try {
    const session = await getCachedSession();
    if (session.role !== 'SUPORTE') {
      throw new ForbiddenError('Acesso exclusivo ao SUPORTE.');
    }
    assertAuthorized(session, 'billing:executive:read');
    const data = await getExecutiveDashboardData(session, parsed.data);
    return { success: true, data };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Erro ao carregar indicadores financeiros.';
    return { success: false, error: message };
  }
}
