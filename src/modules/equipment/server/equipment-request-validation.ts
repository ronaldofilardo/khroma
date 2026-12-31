import { ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { resolveEquipmentRequestDestination } from '../domain/request-rules';

type RequestValidationInput = {
  readonly productId: string;
  readonly isKit?: boolean;
  readonly kitCameraProductId?: string;
  readonly consumerAccountId?: string;
};

/** Valida organização solicitante, produto de hardware, câmera do kit e conta consumidora. */
export async function validateEquipmentRequestCreation(
  tx: TenantTransaction,
  session: Session,
  input: RequestValidationInput,
) {
  const org = await tx.organization.findUnique({
    where: { id: session.organizationId },
    select: {
      id: true,
      isDistributor: true,
      managerId: true,
      manager: { select: { id: true, name: true, isDistributor: true } },
    },
  });
  if (!org) throw new NotFoundError('Organização solicitante não encontrada.');
  if (session.role === 'GESTOR' && !org.isDistributor) {
    throw new ForbiddenError('Apenas o Gestor Distribuidor pode solicitar reposição de equipamentos ao Suporte Central.');
  }

  const routing = resolveEquipmentRequestDestination(org);
  if (input.isKit && routing.destination === 'SUPORTE_CENTRAL') {
    throw new ValidationError(
      'Solicitações de kit estão disponíveis apenas via Gestor Distribuidor. Solicite o equipamento e as câmeras separadamente ao Suporte Central.',
    );
  }

  const product = await tx.product.findFirst({
    where: { id: input.productId, active: true, isHardware: true, deletedAt: null },
    select: { id: true },
  });
  if (!product) {
    throw new ValidationError('Produto de hardware não encontrado ou inativo.', { productId: ['Produto inválido.'] });
  }

  if (input.isKit && input.kitCameraProductId) {
    const camera = await tx.product.findFirst({
      where: { id: input.kitCameraProductId, active: true, isHardware: true, deletedAt: null },
      select: { id: true },
    });
    if (!camera) {
      throw new ValidationError('Modelo de câmera do kit inválido ou inativo.', { kitCameraProductId: ['Câmera inválida.'] });
    }
  }

  if (input.consumerAccountId) {
    const account = await tx.consumerAccount.findFirst({
      where: { id: input.consumerAccountId, organizationId: session.organizationId, deletedAt: null },
      select: { id: true },
    });
    if (!account) throw new NotFoundError('Conta de cliente não encontrada.');
  }

  return { ...routing, managerId: org.managerId };
}
