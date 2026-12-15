import { ValidationError } from '@/server/errors';
import { findCurrentLicensePrice } from '@/modules/catalog/domain/catalog-vigency-rules';

type PricedServiceCandidate = {
  readonly name: string;
  readonly licensePrices?: readonly {
    readonly termMonths?: number;
    readonly validFrom: Date;
    readonly validTo: Date | null;
  }[];
};

/** Garante que cada serviço selecionado possua preço de licença vigente na data informada. */
export function assertServicesHaveCurrentPrice(
  services: readonly PricedServiceCandidate[],
  now: Date,
  contractTermMonths = 24,
): void {
  for (const service of services) {
    if (!Array.isArray(service.licensePrices)) continue;
    if (findCurrentLicensePrice(service.licensePrices, now, contractTermMonths) === null) {
      throw new ValidationError(
        `O serviço "${service.name}" não possui preço de licença vigente.`,
        { serviceIds: ['Selecione apenas serviços com preço vigente.'] },
      );
    }
  }
}
