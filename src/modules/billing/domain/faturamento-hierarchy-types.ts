import type { ConsumerChargeItemDto, HierarchyCharge } from './faturamento-charge-node-types';

export type { ConsumerChargeItemDto, HierarchyCharge };

export type HierarchyOrg = {
  readonly id: string;
  readonly name: string;
  readonly managerId: string | null;
  readonly manager: { readonly id: string; readonly name: string } | null;
};

export type ConsumerHierarchyNode = {
  readonly consumerAccountId: string;
  readonly consumerName: string;
  readonly charges: readonly ConsumerChargeItemDto[];
};

export type IntegratorHierarchyNode = {
  readonly integratorId: string;
  readonly integratorName: string;
  readonly consumers: readonly ConsumerHierarchyNode[];
};

export type GestorHierarchyNode = {
  readonly gestorId: string;
  readonly gestorName: string;
  readonly integrators: readonly IntegratorHierarchyNode[];
};
