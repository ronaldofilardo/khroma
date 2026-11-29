import type { AssetStatus } from '@/modules/contracts/domain/contracts-rules';

/**
 * DTOs serializáveis do painel do Integrador (Sprints C e D).
 * O servidor converte Decimal e Date em primitivos e apura o faturamento
 * (só itens LIGADOS com preço vigente) antes de passar aos componentes.
 * Tipos brutos em `raw-panel-types.ts`; serialização em `panel-serialization.ts`,
 * `account-serialization.ts` e `asset-serialization.ts`.
 */

export type AssetDto = {
  readonly id: string;
  readonly productId: string;
  readonly productCode: string;
  readonly productActive: boolean;
  readonly parentItemId: string | null;
  readonly parentIsActive: boolean;
  readonly equipmentComboId: string | null;
  readonly equipmentComboName: string | null;
  readonly replacedByItemId: string | null;
  readonly isSystemManaged: boolean;
  readonly description: string;
  readonly serialNumber: string | null;
  readonly productLabel: string;
  readonly isHardware: boolean;
  readonly status: AssetStatus;
  readonly currentPrice: number | null;
  readonly enabledAt: string | null;
  readonly disabledAt: string | null;
};

export type AccountDto = {
  readonly id: string;
  readonly name: string;
  readonly kindLabel: string;
  readonly dueDay: number;
  readonly monthlyTotal: number;
  readonly contractedTotal: number;
  readonly enabledWithoutPrice: number;
  readonly items: readonly AssetDto[];
};

export type AssociatedServiceOptionDto = {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly currentPrice: number | null;
};

export type ProductOptionDto = {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly isHardware: boolean;
  readonly hasComodato: boolean;
  readonly currentPrice: number | null;
  readonly associatedServices: readonly AssociatedServiceOptionDto[];
  readonly availableSerials?: readonly { readonly serialNumber: string; readonly batchCode?: string | null }[];
};

export type PanelDto = {
  readonly accounts: readonly AccountDto[];
  readonly products: readonly ProductOptionDto[];
};
