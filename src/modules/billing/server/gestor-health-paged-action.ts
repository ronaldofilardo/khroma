'use server';

import { z } from 'zod';
import { authenticateRequest } from '@/server/authenticate';
import { translateErrorMessage } from '@/lib/error-translator';
import {
  queryGestorHealthPage,
  type GestorHealthPageDto,
  type GestorHealthPageInput,
} from './gestor-health-paged-repository';

const pageInputSchema = z.object({
  tab: z.enum(['integradores', 'clientes']),
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(25),
  filtro: z.string().optional(),
  faixa: z.string().optional(),
  integradorId: z.string().uuid().optional(),
});

type ActionResult<T> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly message: string };

export async function listGestorHealthPageAction(
  rawInput: GestorHealthPageInput,
): Promise<ActionResult<GestorHealthPageDto>> {
  try {
    const session = await authenticateRequest();
    const parsed = pageInputSchema.safeParse(rawInput);
    if (!parsed.success) {
      return { ok: false, message: 'Parâmetros de paginação inválidos.' };
    }
    const data = await queryGestorHealthPage(session, parsed.data);
    return { ok: true, data };
  } catch (error) {
    return { ok: false, message: translateErrorMessage(error) };
  }
}
