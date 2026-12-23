import type { ActivationWorkflowStep } from '@/modules/billing/domain/activation-workflow-rules';

/** Grupo de cobrança da 1ª licença (licença + 1ª parcela de comodato) com etapa e ação de relato. */
export type ActivationGroupDto = {
  readonly kind: 'EQUIPAMENTO' | 'SERVICO' | 'UNICO';
  readonly label: string;
  readonly chargeId: string;
  readonly step: ActivationWorkflowStep;
  readonly canReportPayment: boolean;
  readonly boletoReference?: string | null;
  readonly asaasChargeId?: string | null;
  readonly asaasInvoiceUrl?: string | null;
  readonly dueDate?: string | null;
  readonly totalAmount?: number | null;
  readonly hasComodato?: boolean;
};
