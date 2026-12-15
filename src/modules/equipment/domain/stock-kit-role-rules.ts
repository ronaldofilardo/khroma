import type { StockKitRole, StockSemanticTone } from './stock-tracking-stage-types';

type KitRoleInput = {
  readonly parentInventoryId: string | null;
  readonly bundleComponentCount: number;
};

type KitRoleLabelMeta = {
  readonly label: string;
  readonly shortLabel: string;
  readonly tone: StockSemanticTone;
};

export const STOCK_KIT_ROLE_LABELS: Record<StockKitRole, KitRoleLabelMeta> = {
  STANDALONE: { label: 'Avulso', shortLabel: 'Avulso', tone: 'neutral' },
  KIT_PARENT: { label: 'Kit (Principal)', shortLabel: 'Kit', tone: 'info' },
  KIT_COMPONENT: { label: 'Componente de kit', shortLabel: 'Componente', tone: 'pending' },
};

export function deriveStockKitRole(input: KitRoleInput): StockKitRole {
  if (input.parentInventoryId !== null) return 'KIT_COMPONENT';
  if (input.bundleComponentCount > 0) return 'KIT_PARENT';
  return 'STANDALONE';
}
