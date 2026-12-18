import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import { isCrmManagedServiceCode } from '@/modules/contracts/domain/consumer-crm';
import type { ContractTermMonths } from '@/modules/catalog/domain/contract-term-rules';
import type { KitEquipmentDraft } from './KitEquipmentDraft';
import { hasDistinctUnitServices, resolveUnitServiceLists } from './kit-unit-services';
import { resolveProductPrice } from './kit-pricing';
import type { KitConfirmEquipmentLine, KitConfirmServiceLine } from './kit-confirmation-summary';

export function mapMemberService(
  byId: ReadonlyMap<string, ProductOptionDto>,
  serviceId: string,
  termMonths: ContractTermMonths,
  required = false,
): KitConfirmServiceLine | null {
  const prod = byId.get(serviceId);
  if (!prod || prod.isHardware || isCrmManagedServiceCode(prod.code)) return null;
  return { name: prod.name, monthlyAmount: resolveProductPrice(prod, termMonths), required };
}

function buildServiceLinesForIds(
  byId: ReadonlyMap<string, ProductOptionDto>,
  product: ProductOptionDto | undefined,
  optionalIds: readonly string[],
  termMonths: ContractTermMonths,
): readonly KitConfirmServiceLine[] {
  const baseServices = product?.baseServices ?? [];
  const baseServiceIds = new Set(baseServices.map((service) => service.id));
  return [
    ...baseServices.map((service) => mapMemberService(byId, service.id, termMonths, true)),
    ...[...new Set(optionalIds)]
      .filter((serviceId) => !baseServiceIds.has(serviceId))
      .map((serviceId) => mapMemberService(byId, serviceId, termMonths)),
  ].filter((entry): entry is KitConfirmServiceLine => entry !== null);
}

function mapCatalogRequestLines(
  member: Extract<KitEquipmentDraft, { kind: 'catalogRequest' }>,
  product: ProductOptionDto | undefined,
  byId: ReadonlyMap<string, ProductOptionDto>,
  termMonths: ContractTermMonths,
): readonly KitConfirmEquipmentLine[] {
  const label = product ? `${product.code} — ${product.name}` : 'Equipamento Khroma';
  const unitSupportAmount = product ? resolveProductPrice(product, termMonths) : null;
  const unitLists = resolveUnitServiceLists(member);
  if (member.quantity > 1 && hasDistinctUnitServices(unitLists)) {
    const baseName = member.description.trim() || product?.name || 'Equipamento';
    return unitLists.map((unitIds, idx) => ({
      label, detail: `${baseName} #${idx + 1} · Solicitar remessa (1x)`, quantity: 1,
      unitSupportAmount, services: buildServiceLinesForIds(byId, product, unitIds, termMonths),
    }));
  }
  const quantity = Math.max(1, member.quantity);
  return [{
    label, detail: `Solicitar remessa (${quantity}x)`, quantity,
    unitSupportAmount, services: buildServiceLinesForIds(byId, product, unitLists[0] ?? [], termMonths),
  }];
}

export function mapEquipmentLines(
  member: KitEquipmentDraft,
  byId: ReadonlyMap<string, ProductOptionDto>,
  termMonths: ContractTermMonths,
): readonly KitConfirmEquipmentLine[] {
  if (member.kind === 'thirdParty') {
    return [{
      label: member.name || 'Equipamento de Terceiros',
      detail: `${member.manufacturer || 'Terceiro'} · S/N ${member.serialNumber || '—'}`,
      quantity: 1, unitSupportAmount: 0,
      services: buildServiceLinesForIds(byId, undefined, member.serviceIds ?? [], termMonths),
    }];
  }
  const product = byId.get(member.productId);
  if (member.kind === 'catalogRequest') return mapCatalogRequestLines(member, product, byId, termMonths);
  return [{
    label: product ? `${product.code} — ${product.name}` : 'Equipamento Khroma',
    detail: `S/N ${member.serialNumber || '—'}`,
    quantity: 1, unitSupportAmount: product ? resolveProductPrice(product, termMonths) : null,
    services: buildServiceLinesForIds(byId, product, member.serviceIds ?? [], termMonths),
  }];
}
