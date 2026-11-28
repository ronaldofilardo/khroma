import type { IntegratorItem } from './integrator-fields';
import type { PortfolioConsumerDto } from '@/modules/hierarchy/server/gestor-portfolio-read';

export function filterIntegrators(
  integrators: readonly IntegratorItem[],
  consumersMap: Map<string, PortfolioConsumerDto[]>,
  query: string,
): readonly IntegratorItem[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return integrators;

  return integrators.filter((integ) => {
    if (integ.name.toLowerCase().includes(normalized)) return true;
    const consumers = consumersMap.get(integ.id) ?? [];
    return consumers.some((cons) =>
      cons.name.toLowerCase().includes(normalized) ||
      cons.documentMasked.includes(normalized) ||
      cons.equipmentSerials.some((serial) => serial.toLowerCase().includes(normalized)),
    );
  });
}
