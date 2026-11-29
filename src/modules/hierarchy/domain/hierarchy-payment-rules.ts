import type { PaymentFlow } from '@/modules/hierarchy/types';

export function resolvePaymentConfiguration(paymentFlow: PaymentFlow): {
  paymentFlow: PaymentFlow;
  usesAsaas: boolean;
  operationalFeeAmount: number;
} {
  if (paymentFlow === 'DIRETO') {
    return { paymentFlow: 'DIRETO', usesAsaas: true, operationalFeeAmount: 2.0 };
  }
  return { paymentFlow: 'VIA_INTEGRADOR', usesAsaas: false, operationalFeeAmount: 0.0 };
}
