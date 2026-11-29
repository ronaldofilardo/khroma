'use client';

import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import type { FormState } from '@/lib/form-state';
import { ActivationPriceSummary } from './ActivationPriceSummary';
import type { CatalogPricingState } from './catalog-form-pricing';

/** Resumo de preços (projeção da 1ª licença) e ações do formulário de catálogo. */
export function CatalogActivationFooter({
  disabled,
  pending,
  isHardware,
  selectedProductName,
  selectedServiceCount,
  pricing,
  state,
  onCancel,
}: {
  readonly disabled: boolean;
  readonly pending: boolean;
  readonly isHardware: boolean;
  readonly selectedProductName: string;
  readonly selectedServiceCount: number;
  readonly pricing: CatalogPricingState;
  readonly state: FormState;
  readonly onCancel: () => void;
}) {
  const { canActivateSelectedProduct, productPrice, servicesPrice } = pricing;

  return (
    <>
      <ActivationPriceSummary
        dueNow={pricing.dueAtActivation}
        monthly={pricing.totalMonthlyEstimate}
        dueLabel="Valor estimado da 1ª licença"
        monthlyLabel="Recorrência após ativar"
        rows={[
          {
            label: isHardware ? 'Equipamento selecionado' : 'Serviço selecionado',
            amount: canActivateSelectedProduct ? productPrice : 0,
            detail: selectedProductName,
          },
          {
            label: 'Serviços adicionais',
            amount: canActivateSelectedProduct ? servicesPrice : 0,
            detail: `${selectedServiceCount} serviço(s) selecionado(s), cobrados uma única vez.`,
          },
          {
            label: 'Licença básica CRM',
            amount: pricing.hasNewEligibleUse ? pricing.crmLicenseAmount : 0,
            detail: pricing.crmLineDetail,
          },
        ]}
        notice={pricing.priceNotice}
      />

      <FormFeedback ok={state.ok} message={state.message} />

      <div className="flex items-center justify-end gap-3 pt-2 border-t border-[var(--border-default)]">
        <Button type="button" variant="outline" onClick={onCancel} disabled={disabled || pending}>
          Cancelar
        </Button>
        <Button type="submit" disabled={disabled || pending || (isHardware && !pricing.hasHardwareStock)}>
          {pending ? 'Vinculando…' : '+ Vincular à Conta'}
        </Button>
      </div>
    </>
  );
}
