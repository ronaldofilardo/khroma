import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError, ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import { recordEquipmentAudit } from './equipment-audit';
import { lockEquipmentRequest } from './equipment-request-lock';
import { assertGestorDistributorForEscalation } from './equipment-request-escalation-guards';
import { notifyKitShortageEscalated } from './kit-escalation-notifications';

type EscalateKitInput = {
  readonly originRequestId: string;
  readonly notes?: string;
};

type ShortageEntry = { readonly productId: string; readonly quantity: number };

type LoadedKitRecord = {
  readonly id: string; readonly requestCode: string; readonly destination: string;
  readonly targetOrgId: string | null; readonly requesterOrgId: string;
  readonly requesterOrg?: { readonly name: string } | null;
  readonly productId: string; readonly quantity: number; readonly isKit: boolean;
  readonly kitCamerasCount: number | null; readonly kitCameraProductId: string | null;
  readonly status: string; readonly _count: { readonly fulfillments: number };
};

function assertValidKitOrigin(existing: LoadedKitRecord | null, session: Session): LoadedKitRecord {
  if (!existing) throw new ValidationError('Solicitação de kit não encontrada.');
  if (existing.status !== 'PENDENTE') throw new ValidationError('Apenas solicitações pendentes podem ser encaminhadas.');
  if (!existing.isKit) throw new ValidationError('A solicitação selecionada não é um kit.');
  if (existing.destination !== 'GESTOR_DISTRIBUIDOR' || existing.targetOrgId !== session.organizationId) {
    throw new ForbiddenError('Você não tem permissão para encaminhar esta solicitação de kit.');
  }
  return existing;
}

function buildShortageEntries(existing: LoadedKitRecord, stockRows: readonly { readonly productId: string }[], remainingKits: number): ShortageEntry[] {
  const countByProd = new Map<string, number>();
  for (const row of stockRows) countByProd.set(row.productId, (countByProd.get(row.productId) ?? 0) + 1);
  const entries: ShortageEntry[] = [];
  const parentMissing = Math.max(0, remainingKits - (countByProd.get(existing.productId) ?? 0));
  if (parentMissing > 0) entries.push({ productId: existing.productId, quantity: parentMissing });
  if (existing.kitCameraProductId && existing.kitCamerasCount) {
    const camMissing = Math.max(0, remainingKits * existing.kitCamerasCount - (countByProd.get(existing.kitCameraProductId) ?? 0));
    if (camMissing > 0) entries.push({ productId: existing.kitCameraProductId, quantity: camMissing });
  }
  return entries;
}

export async function escalateKitShortageToSuporte(session: Session, input: EscalateKitInput) {
  assertAuthorized(session, 'equipment:request:manage');
  if (session.role !== 'GESTOR') {
    throw new ForbiddenError('Apenas o Gestor Distribuidor pode encaminhar faltantes ao Suporte Central.');
  }
  return executeTenantTransaction(session, 'equipment:request:manage', async (tx) => {
    const gestorName = await assertGestorDistributorForEscalation(tx, session);
    await lockEquipmentRequest(tx, input.originRequestId);
    const loaded = await tx.equipmentRequest.findUnique({
      where: { id: input.originRequestId },
      select: {
        id: true, requestCode: true, destination: true, targetOrgId: true, requesterOrgId: true,
        requesterOrg: { select: { name: true } },
        productId: true, quantity: true, isKit: true, kitCamerasCount: true, kitCameraProductId: true,
        status: true, _count: { select: { fulfillments: true } },
      },
    });
    const existing = assertValidKitOrigin(loaded, session);
    const remainingKits = Math.max(0, existing.quantity - existing._count.fulfillments);
    if (remainingKits <= 0) throw new ValidationError('Esta solicitação de kit já foi integralmente atendida.');
    const productIds = existing.kitCameraProductId ? [existing.productId, existing.kitCameraProductId] : [existing.productId];
    const stockRows = await tx.equipmentInventory.findMany({
      where: { distributorOrgId: session.organizationId, status: { in: ['ESTOQUE_GESTOR', 'EM_TRANSITO_GESTOR'] }, parentInventoryId: null, productId: { in: productIds } },
      select: { productId: true },
    });
    const shortageEntries = buildShortageEntries(existing, stockRows, remainingKits);
    if (shortageEntries.length === 0) throw new ValidationError('O estoque local ou em trânsito já cobre este kit.');
    const locked = await tx.equipmentRequest.updateMany({
      where: { id: existing.id, status: 'PENDENTE' },
      data: { status: 'ENCAMINHADO_SUPORTE', resolvedAt: null, responseNotes: 'Faltantes do kit encaminhados ao Suporte Central Khroma', updatedBy: session.userId },
    });
    if (locked.count !== 1) throw new ValidationError('Esta solicitação já foi resolvida ou encaminhada.');
    const createdEntries: { id: string; requestCode: string; quantity: number; productLabel?: string }[] = [];
    for (const entry of shortageEntries) {
      const created = await tx.equipmentRequest.create({
        data: {
          requesterOrgId: session.organizationId, destination: 'SUPORTE_CENTRAL', targetOrgId: null,
          productId: entry.productId, quantity: entry.quantity, originRequestId: existing.id,
          notes: input.notes?.trim() || `Reposição para montagem do kit ${existing.requestCode}`, createdBy: session.userId,
        },
        select: { id: true, requestCode: true, quantity: true, product: { select: { code: true, name: true } } },
      });
      createdEntries.push({ id: created.id, requestCode: created.requestCode, quantity: created.quantity, productLabel: created.product ? `${created.product.code} — ${created.product.name}` : undefined });
      await recordEquipmentAudit(tx, session, { action: 'ESCALATE_EQUIPMENT_REQUEST', entityType: 'EquipmentRequest', entityId: created.id, before: { originRequestId: existing.id, status: 'PENDENTE' }, after: { escalatedId: created.id, productId: entry.productId, quantity: entry.quantity } });
    }
    await notifyKitShortageEscalated(tx, { originRequestId: existing.id, originRequestCode: existing.requestCode, requesterOrgId: existing.requesterOrgId, gestorOrgId: session.organizationId, createdEntries, actorId: session.userId, gestorName, requesterName: existing.requesterOrg?.name });
    return { requestCodes: createdEntries.map((entry) => entry.requestCode), totalEntries: createdEntries.length };
  });
}
