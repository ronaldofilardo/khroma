import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { findCurrentLicensePrice } from '@/modules/catalog/domain/catalog-vigency-rules';
import { getEnableValidationError } from '@/modules/contracts/domain/contracts-rules';
import { isThirdPartyHardwareAsset } from '@/modules/contracts/domain/third-party-hardware';
import { CRM_APP_SERVICE_CODE } from './consumer-crm-service';

type StatusAssetProduct = {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly isHardware: boolean;
  readonly hasComodato: boolean;
  readonly active: boolean;
  readonly licensePrices: readonly {
    readonly termMonths?: number;
    readonly validFrom: Date;
    readonly validTo: Date | null;
    readonly amount: { toString(): string };
  }[];
};

type StatusGuardAsset = {
  readonly isThirdPartyHardware: boolean;
  readonly replacedByItemId: string | null;
  readonly status: 'LIGADO' | 'DESLIGADO';
  readonly activationStatus?: string | null;
  readonly product: StatusAssetProduct | null;
};

/** Garante que o ativo possui produto faturável e transição de status válida. */
export function assertAssetStatusToggleable(
  asset: StatusGuardAsset | null,
  desiredStatus: 'LIGADO' | 'DESLIGADO',
  contractTermMonths = 24,
): asserts asset is StatusGuardAsset & { readonly product: StatusAssetProduct } {
  if (asset === null) throw new NotFoundError('Ativo não encontrado.');
  if (isThirdPartyHardwareAsset(asset) || asset.product === null) {
    throw new ValidationError(
      'Equipamento próprio (Não Khroma) não possui licença faturável para ligar ou desligar.',
    );
  }
  if (asset.product.code === CRM_APP_SERVICE_CODE) {
    throw new ValidationError('A licença básica do CRM é gerenciada automaticamente.');
  }
  if (asset.replacedByItemId !== null) {
    throw new ConflictError('Um equipamento já substituído não pode ser reativado.');
  }
  if (
    desiredStatus === 'DESLIGADO' &&
    (asset.activationStatus === 'AGUARDANDO_PAGAMENTO' || asset.activationStatus === 'AGUARDANDO_LOCALIZACAO')
  ) {
    throw new ConflictError(
      'Esta licença ainda aguarda pagamento/localização para ativação e não pode ser desativada. Aguarde a ativação pelo SUPORTE ou cancele a cobrança em Financeiro.',
    );
  }

  const hasCurrentPrice =
    findCurrentLicensePrice(asset.product.licensePrices, new Date(), contractTermMonths) !== null;
  const stateError = getEnableValidationError({
    currentStatus: asset.status,
    desiredStatus,
    hasCurrentPrice,
  });
  if (stateError !== null) {
    throw new ValidationError(stateError, { status: [stateError] });
  }
}
