import type { ContractTermMonths, TermPricesMap } from '@/modules/catalog/domain/contract-term-rules';
import type { AssetStatus } from '@/modules/contracts/domain/contracts-rules';
import type { ActivationStatus } from '@prisma/client';
import type { ActivationWorkflowStep } from '@/modules/billing/domain/activation-workflow-rules';
import type { EquipmentRequestStatus } from '@/modules/equipment/domain/request-status';
import type {
  AccountCommercialTermsDto,
  AccountMarginOverviewDto,
  AssetMarginDto,
} from './margin-dto';

/**
 * DTOs serializáveis do painel do Integrador (Sprints C e D).
 * O servidor converte Decimal e Date em primitivos e apura o faturamento
 * (só itens LIGADOS com preço vigente) antes de passar aos componentes.
 * Tipos brutos em `raw-panel-types.ts`; serialização em `panel-serialization.ts`,
 * `account-serialization.ts` e `asset-serialization.ts`.
 */

export type AssetDto = {
  readonly id: string;
  readonly productId: string | null;
  readonly isThirdPartyHardware?: boolean;
  readonly productCode: string;
  readonly productActive: boolean;
  readonly parentItemId: string | null;
  readonly parentIsActive: boolean;
  readonly equipmentKitId: string | null;
  readonly equipmentKitName: string | null;
  readonly replacedByItemId: string | null;
  readonly isSystemManaged: boolean;
  readonly description: string;
  readonly serialNumber: string | null;
  readonly productLabel: string;
  readonly isHardware: boolean;
  readonly hasComodato: boolean;
  readonly status: AssetStatus;
  /** Etapa da ativação: `AGUARDANDO_PAGAMENTO` até o SUPORTE confirmar a 1ª licença. */
  readonly activationStatus: ActivationStatus;
  readonly currentPrice: number | null;
  readonly enabledAt: string | null;
  readonly disabledAt: string | null;
  /** S/N livres no estoque consignado deste modelo, para o vínculo inline. */
  readonly availableSerials?: readonly { readonly serialNumber: string; readonly batchCode?: string | null }[];
  /** Pedido de remessa em aberto que cobre este ativo (se houver). */
  readonly openRequest?: OpenAssetRequestDto | null;
  /** Margem ativa do Integrador para este produto (ausente para FUNCIONARIO). */
  readonly activeMargin?: AssetMarginDto | null;
};

/** Resumo de um pedido de remessa em aberto associado ao ativo. */
export type OpenAssetRequestDto = {
  readonly id: string;
  readonly requestCode: string;
  readonly status: EquipmentRequestStatus;
  readonly createdAt: string;
};

export type AccountDto = {
  readonly id: string;
  readonly name: string;
  readonly kindLabel: string;
  readonly dueDay: number;
  readonly contractTermMonths?: ContractTermMonths;
  readonly monthlyTotal: number;
  readonly contractedTotal: number;
  readonly enabledWithoutPrice: number;
  readonly items: readonly AssetDto[];
  /** Fluxo manual da 1ª licença: cobrança, etapa atual e permissão de relato. */
  readonly activationChargeId: string | null;
  readonly activationStep: ActivationWorkflowStep | null;
  readonly canReportPayment: boolean;
  /** Preferência de separação do 1º boleto (true = equipamentos × serviços). */
  readonly activationSplit: boolean;
  /** Grupos de ativação (único ou equipamentos/serviços) com a etapa de cada um. */
  readonly activationGroups: readonly ActivationGroupDto[];
  /** Permite gerar o 1º boleto (há itens ligados e nenhuma cobrança em curso). */
  readonly canGenerateBoleto: boolean;
  /** Totais de margem do Integrador na conta (ausente para FUNCIONARIO). */
  readonly marginOverview?: AccountMarginOverviewDto;
  /** Termos comerciais travados na 1ª inserção (ausente para FUNCIONARIO). */
  readonly commercialTerms?: AccountCommercialTermsDto;
};

/** Grupo de cobrança da 1ª licença com sua etapa e ação de relato. */
export type ActivationGroupDto = {
  readonly kind: 'EQUIPAMENTO' | 'SERVICO' | 'UNICO';
  readonly label: string;
  readonly chargeId: string;
  readonly step: ActivationWorkflowStep;
  readonly canReportPayment: boolean;
};

/** Conta montada pela serialização de itens, antes da etapa da 1ª licença. */
export type BaseAccountDto = Omit<
  AccountDto,
  | 'activationChargeId'
  | 'activationStep'
  | 'canReportPayment'
  | 'activationSplit'
  | 'activationGroups'
  | 'canGenerateBoleto'
>;

export type AssociatedServiceOptionDto = {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly currentPrice: number | null;
  readonly pricesByTerm?: TermPricesMap;
};

export type ProductOptionDto = {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly isHardware: boolean;
  readonly hasComodato: boolean;
  readonly currentPrice: number | null;
  readonly pricesByTerm?: TermPricesMap;
  readonly associatedServices: readonly AssociatedServiceOptionDto[];
  readonly availableSerials?: readonly { readonly serialNumber: string; readonly batchCode?: string | null }[];
};

export type PanelDto = {
  readonly accounts: readonly AccountDto[];
  readonly products: readonly ProductOptionDto[];
};
