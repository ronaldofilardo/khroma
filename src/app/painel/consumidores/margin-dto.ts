import type { ContractTermMonths } from '@/modules/catalog/domain/contract-term-rules';

export type RawActiveMargin = {
  readonly productId: string;
  readonly marginPercent: { toString(): string };
  readonly marginAmount: { toString(): string };
  readonly finalClientAmount: { toString(): string };
};

export type RawMarginDefault = {
  readonly marginPercent: { toString(): string };
  readonly includeProductsInMargin: boolean;
  readonly lockedAt: Date | null;
};

export type AssetMarginDto = {
  readonly marginPercent: number;
  readonly marginAmount: number;
  readonly finalClientAmount: number;
};

export type AccountMarginOverviewDto = {
  readonly hasActiveMargin: boolean;
  readonly totalMarginAmount: number;
  readonly clientMonthlyTotal: number;
};

export type AccountCommercialTermsDto = {
  readonly isLocked: boolean;
  readonly marginPercent: number;
  readonly includeProductsInMargin: boolean;
  readonly contractTermMonths?: ContractTermMonths;
  readonly lockedAt: string | null;
  readonly hasSavedTerms?: boolean;
};
