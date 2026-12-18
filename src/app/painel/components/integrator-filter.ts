import type { IntegratorItem } from './integrator-fields';
import type { PortfolioConsumerDto } from '@/modules/hierarchy/server/gestor-portfolio-read';
import {
  matchesIntegratorStatusFilter,
  resolveIntegratorOperationalStatus,
  type IntegratorStatusFilter,
} from '@/modules/hierarchy/domain/integrator-status-rules';

export function filterIntegrators(
  integrators: readonly IntegratorItem[],
  consumersMap: Map<string, PortfolioConsumerDto[]>,
  query: string,
  statusFilter: IntegratorStatusFilter = 'ALL',
): readonly IntegratorItem[] {
  const normalized = query.trim().toLowerCase();

  return integrators.filter((integ) => {
    const summary = resolveIntegratorOperationalStatus(integ);
    if (!matchesIntegratorStatusFilter(summary, statusFilter)) return false;
    if (!normalized) return true;
    if (integ.name.toLowerCase().includes(normalized)) return true;
    const consumers = consumersMap.get(integ.id) ?? [];
    return consumers.some((cons) =>
      cons.name.toLowerCase().includes(normalized) ||
      cons.documentMasked.includes(normalized) ||
      cons.equipmentSerials.some((serial) => serial.toLowerCase().includes(normalized)),
    );
  });
}
