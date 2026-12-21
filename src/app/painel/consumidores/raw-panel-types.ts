/**
 * Tipos brutos retornados pelo Prisma para o painel do Integrador (Sprints C e D).
 * O servidor os converte nos DTOs públicos de `dto.ts` antes do render.
 */

import type { RawActiveMargin, RawMarginDefault } from './margin-dto';
import type { RawAssetLocationFields } from './location-dto';
import type { XeqmateAccountSignalSummary } from '@/modules/equipment/domain/xeqmate-account-status-rules';

export type DecimalLike = { toString(): string };

export type RawPrice = {
  readonly termMonths?: number; readonly validFrom: Date; readonly validTo: Date | null; readonly amount: DecimalLike;
};

export type RawAsset = {
  readonly id: string;
  readonly productId: string | null;
  readonly isThirdPartyHardware?: boolean;
  readonly thirdPartyName?: string | null;
  readonly thirdPartyManufacturer?: string | null;
  readonly parentItemId?: string | null;
  readonly description: string;
  readonly serialNumber?: string | null;
  readonly status: string;
  /** Estado da ativação (fluxo manual da 1ª licença); pode faltar em payloads antigos. */
  readonly activationStatus?: string | null;
  readonly enabledAt: Date | null;
  readonly disabledAt: Date | null;
  readonly product: {
    readonly code: string;
    readonly name: string;
    readonly active: boolean;
    readonly isHardware?: boolean;
    readonly hasComodato?: boolean;
    readonly comodatoMonths?: number | null;
    readonly equipmentPrice?: DecimalLike | null;
    readonly licensePrices?: readonly RawPrice[];
  } | null;
  readonly equipmentKit: { readonly id: string; readonly name: string } | null;
  readonly replacedByItemId?: string | null;
} & RawAssetLocationFields;

export type RawAccount = {
  readonly id: string;
  readonly name: string;
  readonly kind: string;
  readonly dueDay: number;
  readonly dueDayLockedAt?: Date | null;
  readonly contractTermMonths?: number;
  readonly activationSplit: boolean;
  readonly items: readonly RawAsset[];
};

export type RawProduct = {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly isHardware?: boolean;
  readonly hasComodato?: boolean;
  readonly licensePrices?: readonly RawPrice[];
  readonly hardwareServiceLinks?: readonly {
    readonly kind?: string;
    readonly service: {
      readonly id: string;
      readonly code: string;
      readonly name: string;
      readonly active: boolean;
      readonly licensePrices?: readonly RawPrice[];
    };
  }[];
};

export type RawPanel = {
  readonly accounts: readonly RawAccount[];
  readonly products: readonly RawProduct[];
  readonly charges: readonly RawCharge[];
  readonly openRequests?: readonly RawOpenRequest[];
  readonly activeMargins?: readonly RawActiveMargin[];
  readonly marginDefault?: RawMarginDefault | null;
  readonly xeqmateSignals?: ReadonlyMap<string, XeqmateAccountSignalSummary>;
};

/** Pedido de remessa em aberto, usado para sinalizar o ativo que o originou. */
export type RawOpenRequest = {
  readonly id: string;
  readonly requestCode: string;
  readonly contractItemId: string | null;
  readonly consumerAccountId: string | null;
  readonly productId: string;
  readonly quantity: number;
  readonly status: string;
  readonly createdAt: Date;
};

/** Cobrança da conta usada para calcular a etapa da 1ª licença no painel. */
export type RawCharge = {
  readonly id: string;
  readonly consumerAccountId: string;
  readonly channel?: string;
  readonly status: string;
  readonly split: string;
  readonly confirmedBy: string | null;
  readonly boletoSentAt: Date | null;
  readonly integratorReportedPaidAt: Date | null;
  readonly boletoReference?: string | null;
  readonly dueDate?: Date | null;
  readonly totalAmount?: DecimalLike | null;
  readonly items?: readonly { readonly id: string }[];
};

export type RawAvailableStock = {
  readonly serialNumber: string;
  readonly product: { readonly id: string };
  readonly batch?: { readonly code: string } | null;
  readonly bundleComponents?: readonly { readonly serialNumber: string }[];
};
