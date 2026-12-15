'use server';

import { authenticateRequest } from '@/server/authenticate';
import { translateErrorMessage } from '@/lib/error-translator';
import {
  stockSerialDetailInputSchema,
  stockTrackingQuerySchema,
  type StockTrackingQueryInput,
} from '../stock-tracking-schemas';
import { listDistributorStockTracking } from './stock-tracking-read';
import { getDistributorStockSerialDetail } from './stock-tracking-detail-read';
import type { StockTrackingPageDto } from './stock-tracking-types';
import type { StockSerialDetailDto } from './stock-tracking-detail-types';

type ActionEnvelope<T> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly message: string };

export async function listDistributorStockTrackingAction(
  rawInput: Partial<StockTrackingQueryInput>,
): Promise<ActionEnvelope<StockTrackingPageDto>> {
  try {
    const session = await authenticateRequest();
    const parsed = stockTrackingQuerySchema.safeParse(rawInput);
    if (!parsed.success) {
      return { ok: false, message: 'Parâmetros de filtro inválidos.' };
    }
    const payload = await listDistributorStockTracking(session, parsed.data);
    return { ok: true, data: payload };
  } catch (error) {
    return { ok: false, message: translateErrorMessage(error) };
  }
}

export async function getDistributorStockSerialDetailAction(
  serialNumber: string,
): Promise<ActionEnvelope<StockSerialDetailDto>> {
  try {
    const session = await authenticateRequest();
    const parsed = stockSerialDetailInputSchema.safeParse(serialNumber);
    if (!parsed.success) {
      return { ok: false, message: 'Número de série inválido.' };
    }
    const payload = await getDistributorStockSerialDetail(session, parsed.data);
    return { ok: true, data: payload };
  } catch (error) {
    return { ok: false, message: translateErrorMessage(error) };
  }
}
