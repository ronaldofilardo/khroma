import { z } from 'zod';
import { normalizeCepDigits, type CepCoordEntry } from '../domain/equipment-map-location';
import { findCachedCepCoordinates, upsertCepCoordinates, type CepUpsertInput } from './cep-geocode-repository';

const MAX_CEPS_PER_REQUEST = 15;
const BATCH_CONCURRENCY = 5;
const FOUND_TTL_MS = 90 * 24 * 60 * 60 * 1000;
const NEGATIVE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export type CepProviderOutcome =
  | { readonly outcome: 'FOUND'; readonly latitude: number; readonly longitude: number; readonly city: string | null; readonly state: string | null }
  | { readonly outcome: 'NO_COORDS'; readonly city: string | null; readonly state: string | null }
  | { readonly outcome: 'NOT_FOUND' }
  | { readonly outcome: 'TRANSIENT_ERROR' };

export type CepGeocodeProvider = {
  readonly name: string;
  resolveCep(cep: string): Promise<CepProviderOutcome>;
};

const brasilApiResponseSchema = z.object({
  city: z.string().trim().max(120).optional().nullable(),
  state: z.string().trim().length(2).optional().nullable(),
  location: z.object({
    coordinates: z.object({
      latitude: z.union([z.string(), z.number()]).optional().nullable(),
      longitude: z.union([z.string(), z.number()]).optional().nullable(),
    }).optional().nullable(),
  }).optional().nullable(),
});

function parseCoord(rawValue: string | number | null | undefined, minVal: number, maxVal: number): number | null {
  if (rawValue == null || rawValue === '') return null;
  const parsed = Number(rawValue);
  return Number.isFinite(parsed) && parsed >= minVal && parsed <= maxVal ? parsed : null;
}

export const brasilApiCepProvider: CepGeocodeProvider = {
  name: 'brasilapi-v2',
  async resolveCep(cep: string): Promise<CepProviderOutcome> {
    if (!/^\d{8}$/.test(cep)) return { outcome: 'NOT_FOUND' };
    try {
      const response = await fetch(`https://brasilapi.com.br/api/cep/v2/${cep}`, {
        redirect: 'error',
        signal: AbortSignal.timeout(3000),
      });
      if (response.status === 404) return { outcome: 'NOT_FOUND' };
      if (!response.ok) return { outcome: 'TRANSIENT_ERROR' };
      const parsed = brasilApiResponseSchema.safeParse(await response.json());
      if (!parsed.success) return { outcome: 'TRANSIENT_ERROR' };
      const city = parsed.data.city ?? null;
      const state = parsed.data.state ?? null;
      const lat = parseCoord(parsed.data.location?.coordinates?.latitude, -90, 90);
      const lng = parseCoord(parsed.data.location?.coordinates?.longitude, -180, 180);
      return lat != null && lng != null ? { outcome: 'FOUND', latitude: lat, longitude: lng, city, state } : { outcome: 'NO_COORDS', city, state };
    } catch {
      return { outcome: 'TRANSIENT_ERROR' };
    }
  },
};

function toUpsertRecord(cep: string, result: Exclude<CepProviderOutcome, { outcome: 'TRANSIENT_ERROR' }>, providerName: string, nowMs: number): CepUpsertInput {
  if (result.outcome === 'FOUND') {
    return { cep, status: 'FOUND', latitude: result.latitude, longitude: result.longitude, city: result.city, state: result.state, provider: providerName, expiresAt: new Date(nowMs + FOUND_TTL_MS) };
  }
  const city = result.outcome === 'NO_COORDS' ? result.city : null;
  const state = result.outcome === 'NO_COORDS' ? result.state : null;
  return { cep, status: result.outcome, latitude: null, longitude: null, city, state, provider: providerName, expiresAt: new Date(nowMs + NEGATIVE_TTL_MS) };
}

export async function resolveCepsWithCache(
  rawCeps: readonly (string | null | undefined)[],
  provider: CepGeocodeProvider = brasilApiCepProvider,
): Promise<{ readonly cepMap: Map<string, CepCoordEntry>; readonly pendingGeocodeCount: number }> {
  const uniqueCeps = [...new Set(rawCeps.map(normalizeCepDigits).filter((cep): cep is string => Boolean(cep)))];
  const cepMap = new Map<string, CepCoordEntry>();
  if (uniqueCeps.length === 0) return { cepMap, pendingGeocodeCount: 0 };

  const nowMs = Date.now();
  const cached = await findCachedCepCoordinates(uniqueCeps);
  const freshSet = new Set<string>();
  for (const rec of cached) {
    if (rec.status === 'FOUND' && rec.latitude != null && rec.longitude != null) {
      cepMap.set(rec.cep, { latitude: rec.latitude, longitude: rec.longitude, city: rec.city, state: rec.state });
    }
    if (rec.expiresAt.getTime() > nowMs) freshSet.add(rec.cep);
  }

  const missing = uniqueCeps.filter((cep) => !freshSet.has(cep));
  const batchTarget = missing.slice(0, MAX_CEPS_PER_REQUEST);
  const pendingGeocodeCount = Math.max(0, missing.length - batchTarget.length);
  const toPersist: CepUpsertInput[] = [];

  for (let idx = 0; idx < batchTarget.length; idx += BATCH_CONCURRENCY) {
    const slice = batchTarget.slice(idx, idx + BATCH_CONCURRENCY);
    const outcomes = await Promise.allSettled(slice.map(async (cep) => ({ cep, result: await provider.resolveCep(cep) })));
    for (const settled of outcomes) {
      if (settled.status !== 'fulfilled' || settled.value.result.outcome === 'TRANSIENT_ERROR') continue;
      const { cep, result } = settled.value;
      toPersist.push(toUpsertRecord(cep, result, provider.name, nowMs));
      if (result.outcome === 'FOUND') cepMap.set(cep, { latitude: result.latitude, longitude: result.longitude, city: result.city, state: result.state });
    }
  }
  if (toPersist.length > 0) await upsertCepCoordinates(toPersist);
  return { cepMap, pendingGeocodeCount };
}
