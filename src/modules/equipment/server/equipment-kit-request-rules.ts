import { ConflictError, ForbiddenError, ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import type { KitAssemblyInput } from './equipment-kit-assembly-types';

type LoadedKitRequest = {
  readonly id: string;
  readonly destination: string;
  readonly targetOrgId: string | null;
  readonly requesterOrgId: string;
  readonly productId: string;
  readonly quantity: number;
  readonly status: string;
  readonly responseNotes: string | null;
  readonly isKit: boolean;
  readonly kitCamerasCount: number | null;
  readonly kitCameraProductId: string | null;
  readonly _count?: { readonly fulfillments: number };
};

export function assertKitRequestRules(
  req: LoadedKitRequest,
  session: Session,
  input: KitAssemblyInput,
  parentProductId: string,
): number {
  if (req.status !== 'PENDENTE') throw new ConflictError('Apenas solicitações pendentes podem ser montadas.');
  const remaining = (req.quantity ?? 1) - (req._count?.fulfillments ?? 0);
  if (remaining <= 0) throw new ConflictError('Esta solicitação de kit já foi integralmente atendida.');
  const wrongTarget = req.destination !== 'GESTOR_DISTRIBUIDOR'
    || (session.role !== 'SUPORTE' && req.targetOrgId !== session.organizationId);
  if (wrongTarget) throw new ForbiddenError('Solicitação não pertence à carteira deste distribuidor.');
  if (req.requesterOrgId !== input.integratorOrgId) {
    throw new ValidationError('O integrador selecionado não é o solicitante deste kit.');
  }
  if (!req.isKit) throw new ValidationError('A solicitação vinculada não é um kit.');
  if (req.productId !== parentProductId) {
    throw new ValidationError('O equipamento principal selecionado não corresponde ao produto solicitado.');
  }
  if (req.kitCamerasCount && input.componentSerials.length !== req.kitCamerasCount) {
    throw new ValidationError(`Selecione exatamente ${req.kitCamerasCount} câmera(s) para este kit.`);
  }
  return remaining;
}
