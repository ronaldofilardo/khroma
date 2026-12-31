import { assertAuthorized } from '@/server/authorize';
import { getCachedActiveProductsSummary } from '@/server/global-config-cache';
import type { Session } from '@/server/session';

export type SimulatorCatalogOption = {
  readonly code: string;
  readonly name: string;
  readonly isHardware: boolean;
};

export async function listSimulatorCatalogOptions(
  session: Session,
): Promise<readonly SimulatorCatalogOption[]> {
  assertAuthorized(session, 'equipment:signal:simulate');
  return getCachedActiveProductsSummary();
}
