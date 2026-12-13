'use server';

import { z } from 'zod';
import { authenticateRequest } from '@/server/authenticate';
import { translateErrorMessage } from '@/lib/error-translator';
import { getEquipmentMovementTimeline } from './equipment-movement-read';
import type { EquipmentTimelineDto } from '../domain/movement-types';

const timelineInputSchema = z.string().trim().min(1).max(100);

export type TimelineActionResult =
  | { readonly ok: true; readonly data: EquipmentTimelineDto }
  | { readonly ok: false; readonly message: string };

export async function getEquipmentTimelineAction(
  serialNumber: string,
): Promise<TimelineActionResult> {
  try {
    const session = await authenticateRequest();
    const parsed = timelineInputSchema.safeParse(serialNumber);
    if (!parsed.success) {
      return { ok: false, message: 'Número de série inválido.' };
    }
    const data = await getEquipmentMovementTimeline(session, parsed.data);
    return { ok: true, data };
  } catch (error) {
    return {
      ok: false,
      message: translateErrorMessage(error),
    };
  }
}
