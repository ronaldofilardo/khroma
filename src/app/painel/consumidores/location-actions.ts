'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import {
  createInstallationLocation,
  createInstallationPoint,
  createLocationSubdivision,
} from '@/modules/locations/server/location-structure-service';
import { recordLocationCheckin } from '@/modules/locations/server/location-checkin-service';

function toMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Operação falhou. Tente novamente.';
}

export async function createLocationAction(rawInput: unknown) {
  try {
    const session = await authenticateRequest();
    const created = await createInstallationLocation(session, rawInput);
    revalidatePath('/painel/consumidores');
    return {
      ok: true as const,
      location: {
        id: created.id,
        name: created.name,
        latitude: created.latitude !== null ? Number(created.latitude) : null,
        longitude: created.longitude !== null ? Number(created.longitude) : null,
        accuracyMeters: created.accuracyMeters,
        radiusMeters: created.radiusMeters,
        addressSnapshot: created.addressSnapshot,
        expiresAt: created.expiresAt ? created.expiresAt.toISOString() : null,
        subdivisions: [],
        points: [],
      },
    };
  } catch (error) {
    return { ok: false as const, error: toMessage(error) };
  }
}

export async function createSubdivisionAction(rawInput: unknown) {
  try {
    const session = await authenticateRequest();
    const created = await createLocationSubdivision(session, rawInput);
    revalidatePath('/painel/consumidores');
    return { ok: true as const, subdivision: { id: created.id, name: created.name, kind: created.kind } };
  } catch (error) {
    return { ok: false as const, error: toMessage(error) };
  }
}

export async function createPointAction(rawInput: unknown) {
  try {
    const session = await authenticateRequest();
    const created = await createInstallationPoint(session, rawInput);
    revalidatePath('/painel/consumidores');
    return {
      ok: true as const,
      point: { id: created.id, subdivisionId: created.subdivisionId, name: created.name, isIndoor: created.isIndoor },
    };
  } catch (error) {
    return { ok: false as const, error: toMessage(error) };
  }
}

export async function recordCheckinAction(rawInput: unknown) {
  try {
    const session = await authenticateRequest();
    const result = await recordLocationCheckin(session, rawInput);
    revalidatePath('/painel/consumidores');
    revalidatePath('/painel/gestores');
    revalidatePath('/painel/simulador');
    return { ok: true as const, result };
  } catch (error) {
    return { ok: false as const, error: toMessage(error) };
  }
}
