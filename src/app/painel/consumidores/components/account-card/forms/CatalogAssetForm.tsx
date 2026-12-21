'use client';

import { type FC } from 'react';
import type { CatalogAssetFormProps } from './catalog-asset-form-props';
import { createCatalogSubmitHandler, deriveCatalogFormState } from './catalog-form-derived';
import { computeCatalogPricing } from './catalog-form-pricing';
import { computeValidation } from './catalog-form-validation';
import { CatalogProductSelect } from './catalog-product-select';
import { CatalogAssetFields } from './catalog-asset-fields';
import { CatalogServiceFields } from './catalog-service-fields';
import { buildCatalogPreview, CatalogActivationFooter } from './catalog-activation-footer';
import { useSyncComposerPreview } from './composer-preview';

export const CatalogAssetForm: FC<CatalogAssetFormProps> = ({
  accountId, products, parentEquipments = [], selectedProductId, onProductChange,
  serialNumberInput, onSerialNumberChange, descriptionInput, onDescriptionChange,
  selectedServiceIds, onServiceIdsChange, onSubmit, actionState: state, actionPending: pending,
  onCancel, hasEligibleUse = false, disabled = false, marginControl, onPreviewChange,
}) => {
  const {
    selectedProduct, isHardware, associatedServices, generalServices,
    availableHardwareProducts, hasInstalledEquipments,
  } = deriveCatalogFormState(products, parentEquipments, selectedProductId);
  const pricing = computeCatalogPricing({ products, selectedProduct, selectedServiceIds, hasEligibleUse });
  const validation = computeValidation(selectedProduct, serialNumberInput, isHardware, pricing.hasHardwareStock);
  const handleSubmit = createCatalogSubmitHandler(accountId, onSubmit);
  const canActivateImmediately = pricing.canActivateSelectedProduct && (
    !isHardware || ((pricing.requiredServicesCount > 0 || selectedServiceIds.length > 0) && pricing.hasHardwareStock && serialNumberInput.trim().length > 0)
  );
  const preview = buildCatalogPreview(
    isHardware, selectedProduct?.name ?? 'Nenhum produto selecionado.',
    selectedServiceIds.length, pricing, disabled || pending,
  );
  useSyncComposerPreview(preview, onPreviewChange);

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <input type="hidden" name="consumerAccountId" value={accountId} />
      {marginControl && (
        <>
          <input type="hidden" name="marginPercent" value={String(marginControl.marginPercent)} />
          <input type="hidden" name="includeProductsInMargin" value={String(marginControl.includeProducts)} />
          <input type="hidden" name="contractTermMonths" value={String(marginControl.contractTermMonths)} />
        </>
      )}

      <CatalogProductSelect
        accountId={accountId}
        selectedProductId={selectedProductId}
        onProductChange={onProductChange}
        disabled={disabled}
        hasInstalledEquipments={hasInstalledEquipments}
        isHardwareSelected={isHardware}
        availableHardwareProducts={availableHardwareProducts}
        generalServices={generalServices}
        fieldErrors={state.fieldErrors}
      />
      <CatalogAssetFields
        accountId={accountId}
        descriptionInput={descriptionInput}
        onDescriptionChange={onDescriptionChange}
        serialNumberInput={serialNumberInput}
        onSerialNumberChange={onSerialNumberChange}
        isHardware={isHardware}
        availableSerials={pricing.availableSerials}
        disabled={disabled}
        fieldErrors={state.fieldErrors}
        validation={validation}
      />
      <CatalogServiceFields
        accountId={accountId}
        isHardware={isHardware}
        hasSelectedProduct={selectedProduct !== undefined}
        parentEquipments={parentEquipments}
        associatedServices={associatedServices}
        selectedServiceIds={selectedServiceIds}
        onServiceIdsChange={onServiceIdsChange}
        disabled={disabled}
      />
      <CatalogActivationFooter
        disabled={disabled} pending={pending} isHardware={isHardware}
        hasHardwareStock={pricing.hasHardwareStock} canActivateImmediately={canActivateImmediately} state={state} onCancel={onCancel}
      />
    </form>
  );
};
