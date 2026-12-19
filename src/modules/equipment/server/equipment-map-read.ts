import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { groupEquipmentsIntoMapPins } from '../domain/equipment-map-grouping';
import type { RawMapEquipmentRow } from '../domain/equipment-map-location';
import type { EquipmentMapResponseDto } from '../domain/equipment-map-types';
import { equipmentMapQuerySchema, type EquipmentMapQueryInput } from '../equipment-map-schemas';
import { resolveCepsWithCache } from './cep-geocode-service';
import { queryMapEquipmentRows, queryMapFilterOrgs } from './equipment-map-repository';

function extractCandidateCeps(rows: readonly RawMapEquipmentRow[]): (string | null)[] {
  const ceps: (string | null)[] = [];
  for (const row of rows) {
    const hasGps = (row.contractLat != null && row.contractLng != null) || (row.locationLat != null && row.locationLng != null);
    if (hasGps) continue;
    if (row.consumerAccountId && row.consumerCep) ceps.push(row.consumerCep);
    else if (row.assignedOrgId && row.integratorCep) ceps.push(row.integratorCep);
    else if (row.distributorOrgId && row.distributorCep) ceps.push(row.distributorCep);
  }
  return ceps;
}

export async function loadEquipmentMap(
  session: Session,
  rawInput: Partial<EquipmentMapQueryInput> = {},
): Promise<EquipmentMapResponseDto> {
  assertAuthorized(session, 'equipment:stock-read');
  const query = equipmentMapQuerySchema.parse(rawInput);

  const [{ rows, truncated }, orgOptions] = await executeTenantTransaction(
    session,
    'equipment:stock-read',
    (tx) => Promise.all([queryMapEquipmentRows(tx, query), queryMapFilterOrgs(tx)]),
  );

  const candidateCeps = extractCandidateCeps(rows);
  const { cepMap, pendingGeocodeCount } = await resolveCepsWithCache(candidateCeps);
  const { pins, plottedCount, unplottedCount } = groupEquipmentsIntoMapPins(rows, cepMap, query.locationPrecision);

  return {
    pins,
    totalEquipments: rows.length,
    plottedCount,
    unplottedCount,
    pendingGeocodeCount,
    truncated,
    distributors: orgOptions.distributors,
    integrators: orgOptions.integrators,
    fetchedAtIso: new Date().toISOString(),
  };
}
