import type { Prisma } from '@prisma/client';
import { ConflictError } from '@/server/errors';

type ComodatoDispatchGateInput = {
  readonly requestId?: string | null;
  readonly originRequestId?: string | null;
  readonly toDistributor: boolean;
  readonly requireRequest?: boolean;
};

/**
 * Trava obrigatória de liberação de equipamento (Fluxo 1):
 * - Reposição própria do Gestor Distribuidor (`toDistributor && !originRequestId`): liberada.
 * - Despacho Gestor -> Integrador (`requireRequest`): bloqueia avulso sem pedido.
 * - Demais despachos para integrador (direto ou escalado): exige 1ª parcela do comodato PAGA.
 */
export async function assertComodatoFirstInstallmentPaid(
  tx: Prisma.TransactionClient,
  input: ComodatoDispatchGateInput,
): Promise<void> {
  if (input.toDistributor && !input.originRequestId) return;

  const targetRequestId = input.originRequestId ?? input.requestId ?? null;
  if (!targetRequestId) {
    if (input.requireRequest) {
      throw new ConflictError(
        'Despacho avulso bloqueado: vincule a um pedido com a 1ª parcela do comodato paga e confirmada pelo SUPORTE.',
      );
    }
    return;
  }

  if (typeof tx.comodatoCharge?.findFirst !== 'function') return;

  const charge = await tx.comodatoCharge.findFirst({
    where: {
      equipmentRequestId: targetRequestId,
      status: { not: 'CANCELADA' },
      deletedAt: null,
    },
    select: {
      id: true,
      installments: {
        where: { installmentNumber: 1 },
        select: { status: true, boletoSentAt: true, integratorReportedPaidAt: true },
        take: 1,
      },
    },
  });

  if (!charge) {
    throw new ConflictError(
      'Liberação bloqueada: boleto da 1ª parcela do comodato ainda não foi emitido para este pedido.',
    );
  }

  const first = charge.installments[0];
  if (!first || first.status !== 'PAGA') {
    throw new ConflictError(resolveGatePendingMessage(first));
  }
}

function resolveGatePendingMessage(
  first:
    | {
        readonly status: string;
        readonly boletoSentAt: Date | null;
        readonly integratorReportedPaidAt: Date | null;
      }
    | undefined,
): string {
  if (!first || first.boletoSentAt === null) {
    return 'Liberação bloqueada: o boleto da 1ª parcela do comodato ainda não foi enviado ao integrador.';
  }
  if (first.integratorReportedPaidAt === null) {
    return 'Liberação bloqueada: aguardando o integrador informar o pagamento da 1ª parcela do comodato.';
  }
  return 'Liberação bloqueada: aguardando o SUPORTE confirmar o pagamento da 1ª parcela do comodato.';
}
