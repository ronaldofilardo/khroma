import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import type { ActivationStatus } from '@prisma/client';
import { findCurrentLicensePrice } from '@/modules/catalog/domain/catalog-vigency-rules';
import { getEnableValidationError } from '@/modules/contracts/domain/contracts-rules';
import {
  assertCanTransitionActivation,
} from '@/modules/billing/domain/activation-status-rules';
import { requestActivationCharge } from '@/modules/billing/server/activation-charge-request-service';
import {
  CRM_APP_SERVICE_CODE,
  reconcileConsumerAccountCrmService,
} from './consumer-crm-service';
import { assertAssetCanBeEnabled } from './contract-item-enable-validation';
import { setAssetStatusInputSchema } from '@/modules/contracts/contract-item-schemas';
import { assertIntegratorScope } from './integrator-scope-guard';

/**
 * Liga/desliga o licenciamento do ativo em um clique.
 * LIGADO entra no faturamento e vira *solicitação* da 1ª licença (Etapa 1 do
 * fluxo manual); DESLIGADO não é cobrado nem liberado e sai da ativação.
 * Ligar exige preço vigente do produto (Sprint D).
 */
export async function setAssetStatus(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'conta:manage');
  assertIntegratorScope(session);

  const parsed = setAssetStatusInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para licença.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'conta:manage', async (tx) => {
    const asset = await tx.contractItem.findFirst({
      where: { id: input.itemId, organizationId: session.organizationId, deletedAt: null },
      include: {
        product: { select: { id: true, code: true, name: true, isHardware: true, active: true, licensePrices: true } },
      },
    });
    if (asset === null) throw new NotFoundError('Ativo não encontrado.');
    if (asset.product.code === CRM_APP_SERVICE_CODE) {
      throw new ValidationError('A licença básica do CRM é gerenciada automaticamente.');
    }
    if (asset.replacedByItemId !== null) {
      throw new ConflictError('Um equipamento já substituído não pode ser reativado.');
    }
    await assertAssetCanBeEnabled(tx, asset, input.status);

    const hasCurrentPrice =
      findCurrentLicensePrice(asset.product.licensePrices, new Date()) !== null;

    const stateError = getEnableValidationError({
      currentStatus: asset.status,
      desiredStatus: input.status,
      hasCurrentPrice,
    });
    if (stateError !== null) {
      throw new ValidationError(stateError, { status: [stateError] });
    }

    const now = new Date();
    const nextActivationStatus: ActivationStatus =
      input.status === 'LIGADO' ? 'AGUARDANDO_PAGAMENTO' : 'DESATIVADO';
    assertCanTransitionActivation(asset.activationStatus, nextActivationStatus);

    const updated = await tx.contractItem.update({
      where: { id: asset.id },
      data:
        input.status === 'LIGADO'
          ? {
              status: 'LIGADO',
              enabledAt: now,
              disabledAt: null,
              activationStatus: nextActivationStatus,
            }
          : { status: 'DESLIGADO', disabledAt: now, activationStatus: nextActivationStatus },
    });
    await reconcileConsumerAccountCrmService(tx, session, asset.consumerAccountId, now);

    const solicitation =
      input.status === 'LIGADO'
        ? await requestActivationCharge(tx, session, asset.consumerAccountId, now)
        : null;

    await recordAudit(tx, session.userId, session.organizationId, {
      action: input.status === 'LIGADO' ? 'ENABLE_CONTRACT_ASSET' : 'DISABLE_CONTRACT_ASSET',
      entityType: 'ContractItem',
      entityId: asset.id,
      before: { status: asset.status, activationStatus: asset.activationStatus },
      after: {
        status: updated.status,
        activationStatus: updated.activationStatus,
        productCode: asset.product.code,
        at: now,
        activationChargeId: solicitation?.id ?? null,
      },
    });

    return { ...updated, activationChargeId: solicitation?.id ?? null };
  });
}
