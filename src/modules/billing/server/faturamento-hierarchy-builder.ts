import { toChargeItemDto, resolvePriorPaidCharges } from './faturamento-charge-mapper';
import type {
  ConsumerChargeItemDto,
  ConsumerHierarchyNode,
  GestorHierarchyNode,
  HierarchyCharge,
  HierarchyOrg,
} from '@/modules/billing/domain/faturamento-types';

type GestorMapValue = {
  id: string;
  name: string;
  integrators: Map<string, { id: string; name: string; consumers: Map<string, ConsumerHierarchyNode> }>;
};

function initGestorMap(organizations: readonly HierarchyOrg[]): Map<string, GestorMapValue> {
  const gestorMap = new Map<string, GestorMapValue>();
  for (const org of organizations) {
    const managerId = org.manager?.id ?? 'sem-gestor';
    const managerName = org.manager?.name ?? 'Khroma Direto';
    if (!gestorMap.has(managerId)) {
      gestorMap.set(managerId, { id: managerId, name: managerName, integrators: new Map() });
    }
    const gestorEntry = gestorMap.get(managerId)!;
    if (!gestorEntry.integrators.has(org.id)) {
      gestorEntry.integrators.set(org.id, { id: org.id, name: org.name, consumers: new Map() });
    }
  }
  return gestorMap;
}

/** Mapa {conta → cobranças pagas} que alimenta a regra da "1ª licença" (P3). */
export function toPaidCountMap(
  rows: readonly { readonly consumerAccountId: string; readonly _count: { readonly _all: number } }[],
): Map<string, number> {
  const counts = new Map<string, number>();
  if (!Array.isArray(rows)) return counts;
  for (const row of rows) {
    counts.set(row.consumerAccountId, row._count._all);
  }
  return counts;
}

function appendCharge(
  integratorConsumers: Map<string, ConsumerHierarchyNode>,
  charge: HierarchyCharge,
  sequence: number,
  isSuporte: boolean,
  priorPaidChargesCount: number,
): void {
  let consumerEntry = integratorConsumers.get(charge.consumerAccountId);
  if (consumerEntry === undefined) {
    consumerEntry = {
      consumerAccountId: charge.consumerAccountId,
      consumerName: charge.consumerAccount.name,
      charges: [],
    };
    integratorConsumers.set(charge.consumerAccountId, consumerEntry);
  }
  (consumerEntry.charges as ConsumerChargeItemDto[]).push(
    toChargeItemDto({ charge, sequence, isSuporte, priorPaidChargesCount }),
  );
}

export function assembleHierarchy(
  organizations: readonly HierarchyOrg[],
  charges: readonly HierarchyCharge[],
  isSuporte: boolean,
  paidCounts: ReadonlyMap<string, number>,
): GestorHierarchyNode[] {
  const gestorMap = initGestorMap(organizations);
  const sequenceMap = new Map<string, number>();
  const organizationById = new Map(organizations.map((org) => [org.id, org]));

  for (const charge of charges) {
    const sequence = (sequenceMap.get(charge.consumerAccountId) ?? 0) + 1;
    sequenceMap.set(charge.consumerAccountId, sequence);

    const org = organizationById.get(charge.organizationId);
    if (org === undefined) continue;
    const gestorEntry = gestorMap.get(org.manager?.id ?? 'sem-gestor');
    const integratorEntry = gestorEntry?.integrators.get(charge.organizationId);
    if (integratorEntry === undefined) continue;

    appendCharge(
      integratorEntry.consumers,
      charge,
      sequence,
      isSuporte,
      resolvePriorPaidCharges(charge, paidCounts),
    );
  }

  return Array.from(gestorMap.values()).map((gestor) => ({
    gestorId: gestor.id,
    gestorName: gestor.name,
    integrators: Array.from(gestor.integrators.values()).map((integrator) => ({
      integratorId: integrator.id,
      integratorName: integrator.name,
      consumers: Array.from(integrator.consumers.values()),
    })),
  }));
}
