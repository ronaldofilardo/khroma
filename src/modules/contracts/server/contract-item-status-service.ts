import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { findCurrentLicensePrice } from '@/modules/catalog/domain/catalog-vigency-rules';
import { getEnableValidationError } from '@/modules/contracts/domain/contracts-rules';
import {
  CRM_APP_SERVICE_CODE,
  reconcileConsumerAccountCrmService,
} from './consumer-crm-service';
import { setAssetStatusInputSchema } from '@/modules/contracts/contract-item-schemas';
import { assertIntegratorScope } from './integrator-scope-guard';

/**
 * Liga/desliga o licenciamento do ativo em um clique.
 * LIGADO entra no faturamento e é liberado; DESLIGADO não é cobrado nem
 * liberado. Ligar exige preço vigente do produto (Sprint D).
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
      where: { id: input.itemId, organizationId: session.organizationId },
      include: {
        product: { select: { id: true, code: true, name: true, active: true, licensePrices: true } },
      },
    });
    if (asset === null) throw new NotFoundError('Ativo não encontrado.');
    if (asset.product.code === CRM_APP_SERVICE_CODE) {
      throw new ValidationError('A licença básica do CRM é gerenciada automaticamente.');
    }
    if (asset.replacedByItemId !== null) {
      throw new ConflictError('Um equipamento já substituído não pode ser reativado.');
    }
    if (input.status === 'LIGADO' && asset.parentItemId !== null) {
      const parent = await tx.contractItem.findFirst({
        where: {
          id: asset.parentItemId,
          consumerAccountId: asset.consumerAccountId,
          deletedAt: null,
          status: 'LIGADO',
          product: { is: { active: true, deletedAt: null } },
        },
        select: { id: true },
      });
      if (parent === null) {
        throw new ValidationError('Ative primeiro o equipamento associado a este serviço.', {
          status: ['O serviço só pode ser ativado com o equipamento pai ativo e aprovado.'],
        });
      }
    }
    if (input.status === 'LIGADO' && !asset.product.active) {
      throw new ValidationError('O produto ainda não está aprovado e ativo no catálogo.', {
        status: ['Aguarde a aprovação do produto pelo Suporte.'],
      });
    }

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
    const updated = await tx.contractItem.update({
      where: { id: asset.id },
      data:
        input.status === 'LIGADO'
          ? { status: 'LIGADO', enabledAt: now, disabledAt: null }
          : { status: 'DESLIGADO', disabledAt: now },
    });
    await reconcileConsumerAccountCrmService(tx, session, asset.consumerAccountId, now);

    await recordAudit(tx, session.userId, session.organizationId, {
      action: input.status === 'LIGADO' ? 'ENABLE_CONTRACT_ASSET' : 'DISABLE_CONTRACT_ASSET',
      entityType: 'ContractItem',
      entityId: asset.id,
      before: { status: asset.status },
      after: { status: updated.status, productCode: asset.product.code, at: now },
    });

    return updated;
  });
}
