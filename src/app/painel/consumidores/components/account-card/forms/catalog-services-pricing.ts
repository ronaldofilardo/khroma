import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import { CRM_APP_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';

export type ServicesBreakdown = {
  readonly servicesPrice: number;
  readonly requiredServicesCount: number;
  readonly optionalServicesCount: number;
};

/** Calcula o total de serviços distinguindo obrigatórios (`baseServices`) e opcionais. */
export function computeServicesBreakdown(
  products: readonly ProductOptionDto[],
  selectedProduct: ProductOptionDto | undefined,
  selectedServiceIds: readonly string[],
  isHardware: boolean,
  canActivate: boolean,
): ServicesBreakdown {
  if (!isHardware || !canActivate) {
    return { servicesPrice: 0, requiredServicesCount: 0, optionalServicesCount: 0 };
  }
  const baseServices = (selectedProduct?.baseServices ?? []).filter(
    (srv) => srv.code !== CRM_APP_SERVICE_CODE,
  );
  const serviceById = new Map(baseServices.map((srv) => [srv.id, srv]));
  let optionalServicesCount = 0;
  for (const serviceId of new Set(selectedServiceIds)) {
    const found = products.find((product) => product.id === serviceId);
    if (found && found.code !== CRM_APP_SERVICE_CODE && !serviceById.has(serviceId)) {
      serviceById.set(serviceId, found);
      optionalServicesCount += 1;
    }
  }
  const rawServices = [...serviceById.values()].reduce(
    (sum, srv) => (srv.code !== CRM_APP_SERVICE_CODE ? sum + (srv.currentPrice ?? 0) : sum),
    0,
  );
  return {
    servicesPrice: Number(rawServices.toFixed(2)),
    requiredServicesCount: baseServices.length,
    optionalServicesCount,
  };
}
