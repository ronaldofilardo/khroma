import type { KitEquipmentDraft } from './kit-equipment-draft-types';

type CatalogRequestDraft = Extract<KitEquipmentDraft, { kind: 'catalogRequest' }>;

/** Retorna a lista de serviços opcionais por unidade para qualquer membro do kit. */
export function resolveUnitServiceLists(
  member: KitEquipmentDraft,
): readonly (readonly string[])[] {
  if (member.kind !== 'catalogRequest') return [member.serviceIds ?? []];
  const qty = Math.max(1, member.quantity);
  if (member.unitServiceIds) {
    return Array.from({ length: qty }, (_, idx) => [...(member.unitServiceIds?.[idx] ?? [])]);
  }
  const baseIds = member.serviceIds ?? [];
  return Array.from({ length: qty }, () => [...baseIds]);
}

/** Redimensiona as listas de serviços ao alterar a quantidade (novas unidades nascem só com obrigatórios). */
export function resizeUnitServiceIds(
  member: CatalogRequestDraft,
  nextQuantity: number,
): CatalogRequestDraft {
  const clamped = Math.max(1, Math.min(20, nextQuantity));
  const current = resolveUnitServiceLists(member);
  if (clamped === 1) {
    return {
      kind: 'catalogRequest',
      productId: member.productId,
      description: member.description,
      quantity: 1,
      serviceIds: [...(current[0] ?? [])],
    };
  }
  const resized = Array.from({ length: clamped }, (_, idx) =>
    idx < current.length ? [...(current[idx] ?? [])] : [],
  );
  return { ...member, quantity: clamped, unitServiceIds: resized };
}

/** União de todos os serviços opcionais escolhidos em qualquer unidade do membro. */
export function collectAllMemberServiceIds(member: KitEquipmentDraft): string[] {
  return [...new Set(resolveUnitServiceLists(member).flatMap((list) => list))];
}

function normalizeUnitKey(serviceIds: readonly string[]): string {
  return [...new Set(serviceIds)].sort().join(',');
}

/** Verdadeiro quando alguma unidade possui conjunto distinto de serviços opcionais. */
export function hasDistinctUnitServices(lists: readonly (readonly string[])[]): boolean {
  if (lists.length <= 1) return false;
  const firstKey = normalizeUnitKey(lists[0] ?? []);
  return lists.some((list) => normalizeUnitKey(list) !== firstKey);
}

/** Remove de `sharedServiceIds` qualquer serviço já selecionado em alguma unidade de membro. */
export function pruneConflictingSharedServices(
  members: readonly KitEquipmentDraft[],
  sharedServiceIds: readonly string[],
): string[] {
  const used = new Set(members.flatMap(collectAllMemberServiceIds));
  return sharedServiceIds.filter((serviceId) => !used.has(serviceId));
}

function buildUnitDescription(rawDescription: string, index: number): string {
  const trimmed = rawDescription.trim();
  if (!trimmed) return rawDescription;
  return `${trimmed.slice(0, 194)} #${index + 1}`.slice(0, 200);
}

/** Serializa os membros para o backend expandindo unidades quando houver serviços distintos. */
export function serializeKitMembersForSubmit(
  members: readonly KitEquipmentDraft[],
): readonly KitEquipmentDraft[] {
  return members.flatMap<KitEquipmentDraft>((member) => {
    if (member.kind !== 'catalogRequest') return [member];
    const unitLists = resolveUnitServiceLists(member);
    if (member.quantity <= 1 || !hasDistinctUnitServices(unitLists)) {
      return [{
        kind: 'catalogRequest' as const,
        productId: member.productId,
        description: member.description,
        quantity: member.quantity,
        serviceIds: [...(unitLists[0] ?? [])],
      }];
    }
    return unitLists.map((unitIds, idx) => ({
      kind: 'catalogRequest' as const,
      productId: member.productId,
      description: buildUnitDescription(member.description, idx),
      quantity: 1,
      serviceIds: [...unitIds],
    }));
  });
}
