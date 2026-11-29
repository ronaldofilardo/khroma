import { findCurrentLicensePrice } from '@/modules/catalog/domain/catalog-vigency-rules';
import {
  canReportPayment,
  resolveActivationStep,
} from '@/modules/billing/domain/activation-workflow-rules';
import type { ActivationWorkflowStep } from '@/modules/billing/domain/activation-workflow-rules';
import type {
  AssociatedServiceOptionDto,
  AccountDto,
  PanelDto,
  ProductOptionDto,
} from '@/app/painel/consumidores/dto';
import type {
  RawAvailableStock,
  RawCharge,
  RawPanel,
} from '@/app/painel/consumidores/raw-panel-types';
import { toAccountDto } from './account-serialization';

type AccountActivationState = {
  readonly activationChargeId: string | null;
  readonly activationStep: ActivationWorkflowStep | null;
  readonly canReportPayment: boolean;
};

const NO_ACTIVATION: AccountActivationState = {
  activationChargeId: null,
  activationStep: null,
  canReportPayment: false,
};

/**
 * Etapa da 1ª licença da conta a partir das cobranças já carregadas — sem
 * consulta extra. `priorPaidChargesCount` é a contagem de quitadas da conta
 * excluindo a própria (regra da "1ª licença", P3).
 */
function resolveAccountActivation(
  charges: readonly RawCharge[],
  consumerAccountId: string,
): AccountActivationState {
  const fromAccount = charges.filter(
    (charge) => charge.consumerAccountId === consumerAccountId && charge.status !== 'CANCELADA',
  );
  if (fromAccount.length === 0) return NO_ACTIVATION;

  const paidTotal = fromAccount.filter((charge) => charge.status === 'PAGA').length;
  const activation = fromAccount.find(
    (charge) => (charge.status === 'PAGA' ? paidTotal - 1 : paidTotal) === 0,
  );
  if (activation === undefined) return NO_ACTIVATION;

  const view = {
    status: activation.status,
    boletoSentAt: activation.boletoSentAt,
    integratorReportedPaidAt: activation.integratorReportedPaidAt,
    confirmedBy: activation.confirmedBy,
    priorPaidChargesCount: activation.status === 'PAGA' ? paidTotal - 1 : paidTotal,
  };
  return {
    activationChargeId: activation.id,
    activationStep: resolveActivationStep(view),
    canReportPayment: canReportPayment(view),
  };
}

/**
 * Serialização do painel bruto → `PanelDto` (Sprints C e D).
 * Contas, opções de produto com preço vigente e estoque disponível.
 */
export function toPanelDto(
  raw: RawPanel,
  now: Date,
  availableStock: readonly RawAvailableStock[] = [],
): PanelDto {
  const accounts: AccountDto[] = raw.accounts.map((account) => ({
    ...toAccountDto(account, now),
    ...resolveAccountActivation(raw.charges, account.id),
  }));

  const products: ProductOptionDto[] = raw.products.map((product) => {
    const price = product.licensePrices ? findCurrentLicensePrice(product.licensePrices, now) : null;
    const associatedServices: AssociatedServiceOptionDto[] = (product.hardwareServiceLinks ?? [])
      .filter((link) => link.kind !== 'OBRIGATORIO' && link.service.active)
      .map((link) => {
        const srvPrice = link.service.licensePrices
          ? findCurrentLicensePrice(link.service.licensePrices, now)
          : null;
        return {
          id: link.service.id,
          code: link.service.code,
          name: link.service.name,
          currentPrice: srvPrice === null ? null : Number(String(srvPrice.amount)),
        };
      });

    const availableSerials = availableStock
      .filter((inv) => inv.product.id === product.id)
      .map((inv) => ({ serialNumber: inv.serialNumber, batchCode: inv.batch?.code ?? null }));

    return {
      id: product.id,
      code: product.code,
      name: product.name,
      isHardware: Boolean(product.isHardware),
      hasComodato: Boolean(product.hasComodato),
      currentPrice: price === null ? null : Number(String(price.amount)),
      associatedServices,
      availableSerials,
    };
  });

  return { accounts, products };
}
