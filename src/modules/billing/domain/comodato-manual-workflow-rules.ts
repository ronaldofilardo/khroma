export type ComodatoManualStep =
  | 'SOLICITACAO'
  | 'BOLETO_ENVIADO'
  | 'PAGO_INFORMADO'
  | 'PAGA';

export type ComodatoInstallmentView = {
  readonly installmentNumber: number;
  readonly status: string;
  readonly boletoSentAt: Date | null;
  readonly integratorReportedPaidAt: Date | null;
};

function isOpenComodatoStatus(status: string): boolean {
  return status === 'EMITIDA' || status === 'VENCIDA';
}

export function resolveComodatoInstallmentStep(
  view: ComodatoInstallmentView,
): ComodatoManualStep | null {
  if (view.status === 'PAGA') return 'PAGA';
  if (!isOpenComodatoStatus(view.status)) return null;
  if (view.integratorReportedPaidAt !== null) return 'PAGO_INFORMADO';
  if (view.boletoSentAt !== null) return 'BOLETO_ENVIADO';
  return 'SOLICITACAO';
}

export function canSendComodatoBoleto(view: ComodatoInstallmentView): boolean {
  return (
    view.installmentNumber >= 1 &&
    isOpenComodatoStatus(view.status) &&
    view.boletoSentAt === null
  );
}

export function canReportComodatoPayment(view: ComodatoInstallmentView): boolean {
  return (
    view.installmentNumber >= 1 &&
    isOpenComodatoStatus(view.status) &&
    view.boletoSentAt !== null &&
    view.integratorReportedPaidAt === null
  );
}

export function canConfirmComodatoPayment(view: ComodatoInstallmentView): boolean {
  return (
    view.installmentNumber >= 1 &&
    isOpenComodatoStatus(view.status) &&
    view.boletoSentAt !== null &&
    view.integratorReportedPaidAt !== null
  );
}

export function canActorSendComodatoBoleto(input: {
  readonly actorScope: string;
  readonly actorOrgId: string;
  readonly managerId: string | null;
}): boolean {
  if (input.actorScope === 'SUPORTE') return true;
  if (input.actorScope === 'GESTOR') {
    return input.managerId !== null && input.managerId === input.actorOrgId;
  }
  return false;
}
