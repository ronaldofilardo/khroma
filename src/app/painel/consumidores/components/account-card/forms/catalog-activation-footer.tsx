'use client';

import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import type { FormState } from '@/lib/form-state';
import type { ComposerPreviewData } from './composer-preview';
import type { CatalogPricingState } from './catalog-form-pricing';

function computeCatalogMarginAmounts(pricing: CatalogPricingState, isHardware: boolean) {
  const { canActivateSelectedProduct, productPrice, servicesPrice } = pricing;
  if (!canActivateSelectedProduct) {
    return { equipmentAmount: 0, servicesAmount: 0, crmAmount: 0 };
  }
  return {
    equipmentAmount: isHardware ? productPrice : 0,
    servicesAmount: isHardware ? servicesPrice : productPrice + servicesPrice,
    crmAmount: pricing.hasNewEligibleUse ? (pricing.crmLicenseAmount ?? 0) : 0,
  };
}

function formatServicesDetail(requiredCount: number, optionalCount: number): string {
  if (requiredCount > 0 && optionalCount > 0) {
    return `${requiredCount} obrigatório(s) + ${optionalCount} adicional(is) selecionado(s).`;
  }
  if (requiredCount > 0) {
    return `${requiredCount} serviço(s) obrigatório(s) incluso(s) no equipamento.`;
  }
  return `${optionalCount} serviço(s) selecionado(s), cobrados uma única vez.`;
}

/** Monta o resumo e a base de margem da aba Catálogo Homologado para o painel superior. */
export function buildCatalogPreview(
  isHardware: boolean,
  selectedProductName: string,
  selectedServiceCount: number,
  pricing: CatalogPricingState,
  disabled: boolean,
): ComposerPreviewData {
  const { canActivateSelectedProduct, productPrice, servicesPrice } = pricing;
  const marginAmounts = computeCatalogMarginAmounts(pricing, isHardware);
  const optionalCount = pricing.requiredServicesCount > 0 ? pricing.optionalServicesCount : selectedServiceCount;

  return {
    dueNow: pricing.dueAtActivation,
    dueLabel: 'Valor estimado da 1ª licença',
    rows: [
      { label: isHardware ? 'Equipamento selecionado' : 'Serviço selecionado', amount: canActivateSelectedProduct ? productPrice : 0, detail: selectedProductName },
      { label: 'Serviços adicionais', amount: canActivateSelectedProduct ? servicesPrice : 0, detail: formatServicesDetail(pricing.requiredServicesCount, optionalCount) },
      { label: 'Licença básica CRM', amount: marginAmounts.crmAmount, detail: pricing.crmLineDetail },
    ],
    notice: pricing.priceNotice,
    equipmentAmount: marginAmounts.equipmentAmount,
    servicesAmount: marginAmounts.servicesAmount,
    crmAmount: marginAmounts.crmAmount,
    showIncludeProducts: isHardware,
    disabled,
  };
}

/** Ações de envio e feedback do catálogo homologado (resumo exibido no topo). */
export function CatalogActivationFooter({
  disabled,
  pending,
  isHardware,
  hasHardwareStock,
  canActivateImmediately = false,
  state,
  onCancel,
}: {
  readonly disabled: boolean;
  readonly pending: boolean;
  readonly isHardware: boolean;
  readonly hasHardwareStock: boolean;
  readonly canActivateImmediately?: boolean;
  readonly state: FormState;
  readonly onCancel: () => void;
}) {
  const blocked = disabled || pending;

  return (
    <>
      <FormFeedback ok={state.ok} message={state.message} />
      {canActivateImmediately && (
        <label className="flex cursor-pointer items-center gap-2 rounded border border-[var(--status-info-border)] bg-[var(--status-info-surface)] px-3 py-2 text-xs text-[var(--status-info-text)]">
          <input type="checkbox" name="activateImmediately" value="true" defaultChecked={false} className="h-4 w-4 rounded" />
          <span className="font-semibold">Já solicitar 1ª licença ao vincular</span>
        </label>
      )}
      <div className="flex items-center justify-end gap-3 border-t border-[var(--border-default)] pt-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={blocked}>Cancelar</Button>
        <Button type="submit" disabled={blocked || (isHardware && !hasHardwareStock)}>
          {pending ? 'Vinculando…' : '+ Vincular à Conta'}
        </Button>
      </div>
    </>
  );
}
