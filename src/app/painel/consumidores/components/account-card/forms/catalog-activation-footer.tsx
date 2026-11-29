'use client';

import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import type { FormState } from '@/lib/form-state';
import { ActivationPriceSummary } from './ActivationPriceSummary';
import type { CatalogPricingState } from './catalog-form-pricing';

/** Checkbox de ativação imediata, resumo de preços e ações do formulário. */
export function CatalogActivationFooter({
  activateNow,
  onActivateNowChange,
  disabled,
  pending,
  isHardware,
  selectedProductName,
  selectedServiceCount,
  pricing,
  state,
  onCancel,
}: {
  readonly activateNow: boolean;
  readonly onActivateNowChange: (checked: boolean) => void;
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
      <label className="flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer">
        <input
          type="checkbox"
          name="status"
          value="LIGADO"
          checked={activateNow}
          onChange={(event) => onActivateNowChange(event.target.checked)}
          disabled={disabled}
          className="rounded border-[var(--border-default)] accent-[var(--color-primary)]"
        />
        <span>Ativar licença imediatamente (1ª licença cheia à vista, depois mensal)</span>
      </label>

      <ActivationPriceSummary
        dueNow={pricing.dueAtActivation}
        monthly={pricing.totalMonthlyEstimate}
        dueLabel={activateNow ? 'Valor estimado na ativação' : 'Valor a pagar agora'}
        monthlyLabel="Valor mensal após ativar"
        rows={[
          {
            label: isHardware ? 'Equipamento selecionado' : 'Serviço selecionado',
            amount: activateNow && canActivateSelectedProduct ? productPrice : 0,
            detail: selectedProductName,
          },
          {
            label: 'Serviços adicionais',
            amount: activateNow && canActivateSelectedProduct ? servicesPrice : 0,
            detail: `${selectedServiceCount} serviço(s) selecionado(s), cobrados uma única vez.`,
          },
          {
            label: 'Licença básica CRM',
            amount:
              activateNow && pricing.hasNewEligibleUse
                ? pricing.crmLicenseAmount
                : 0,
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
