'use server';

import { authenticateRequest } from '@/server/authenticate';
import { translateErrorMessage } from '@/lib/error-translator';
import type { EquipmentMapResponseDto } from '../domain/equipment-map-types';
import { equipmentMapQuerySchema, type EquipmentMapQueryInput } from '../equipment-map-schemas';
import { loadEquipmentMap } from './equipment-map-read';

type ActionEnvelope<T> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly message: string };

export async function getEquipmentMapAction(
  rawInput: Partial<EquipmentMapQueryInput> = {},
): Promise<ActionEnvelope<EquipmentMapResponseDto>> {
  try {
    const session = await authenticateRequest();
    const parsed = equipmentMapQuerySchema.safeParse(rawInput);
    if (!parsed.success) {
      return { ok: false, message: 'Filtros do mapa inválidos.' };
    }
    const payload = await loadEquipmentMap(session, parsed.data);
    return { ok: true, data: payload };
  } catch (error) {
    return { ok: false, message: translateErrorMessage(error) };
  }
}
