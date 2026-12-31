import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { lockAccountCommercialTermsOnCommitment } from '@/modules/billing/server/commercial-terms-commitment';
import { resolveEquipmentRequestDestination } from '../domain/request-rules';
import { recordEquipmentAudit } from './equipment-audit';
import { notifyEquipmentRequestCreated } from './equipment-request-notifications';

const OPEN_STATUSES = ['PENDENTE', 'ENCAMINHADO_SUPORTE'] as const;

/**
 * Cria um pedido de remessa (1 unidade) vinculado a um ativo específico que
 * aguarda S/N. O destino é resolvido automaticamente (gestor distribuidor ou
 * suporte central) conforme a configuração da organização.
 */
export async function requestEquipmentForAsset(
  session: Session,
  input: { readonly itemId: string; readonly notes?: string },
) {
  assertAuthorized(session, 'equipment:request');

  return executeTenantTransaction(session, 'equipment:request', async (tx) => {
    const asset = await tx.contractItem.findFirst({
      where: { id: input.itemId, organizationId: session.organizationId, deletedAt: null },
      select: {
        id: true,
        consumerAccountId: true,
        productId: true,
        isThirdPartyHardware: true,
        serialNumber: true,
        replacedByItemId: true,
        product: { select: { id: true, code: true, name: true, isHardware: true, active: true, deletedAt: true } },
      },
    });
    if (asset === null) throw new NotFoundError('Ativo não encontrado.');
    if (
      asset.isThirdPartyHardware ||
      asset.productId === null ||
      !asset.product?.isHardware ||
      !asset.product.active ||
      asset.product.deletedAt !== null
    ) {
      throw new ValidationError('O ativo não é um equipamento homologado disponível para remessa.');
    }
    if (asset.serialNumber !== null) {
      throw new ConflictError('Este ativo já possui número de série vinculado.');
    }
    if (asset.replacedByItemId !== null) {
      throw new ConflictError('Ativo já substituído não pode solicitar remessa.');
    }

    const existing = await tx.equipmentRequest.findFirst({
      where: { requesterOrgId: session.organizationId, status: { in: [...OPEN_STATUSES] }, contractItemId: asset.id, deletedAt: null },
      select: { id: true },
    });
    if (existing !== null) {
      throw new ConflictError('Já existe uma solicitação de remessa em aberto para este ativo.');
    }

    const org = await tx.organization.findUnique({
      where: { id: session.organizationId },
      select: {
        id: true,
        managerId: true,
        manager: { select: { id: true, name: true, isDistributor: true } },
      },
    });
    if (org === null) throw new NotFoundError('Organização solicitante não encontrada.');
    const routing = resolveEquipmentRequestDestination(org);

    const created = await tx.equipmentRequest.create({
      data: {
        requesterOrgId: session.organizationId,
        destination: routing.destination,
        targetOrgId: routing.targetOrgId,
        productId: asset.productId,
        quantity: 1,
        consumerAccountId: asset.consumerAccountId,
        contractItemId: asset.id,
        notes: input.notes?.trim() || null,
        createdBy: session.userId,
      },
      include: {
        product: { select: { id: true, code: true, name: true } },
        consumerAccount: { select: { id: true, name: true } },
      },
    });
    await lockAccountCommercialTermsOnCommitment(tx, session, asset.consumerAccountId, 'EQUIPMENT_REQUEST');
    await recordEquipmentAudit(tx, session, {
      action: 'CREATE_ASSET_EQUIPMENT_REQUEST',
      entityType: 'EquipmentRequest',
      entityId: created.id,
      after: { requestCode: created.requestCode, contractItemId: asset.id, consumerAccountId: asset.consumerAccountId },
    });
    await notifyEquipmentRequestCreated(tx, {
      requestId: created.id, requestCode: created.requestCode,
      destination: routing.destination, targetOrgId: routing.targetOrgId,
      quantity: 1, actorId: session.userId,
      requesterOrgId: session.organizationId, gestorOrgId: org.managerId,
    });
    return created;
  });
}
