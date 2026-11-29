'use client';

import { useState, type FC } from 'react';
import type { CatalogAssetFormProps } from './catalog-asset-form-props';
import { createCatalogSubmitHandler, deriveCatalogFormState } from './catalog-form-derived';
import { computeCatalogPricing } from './catalog-form-pricing';
import { computeValidation } from './catalog-form-validation';
import { CatalogProductSelect } from './catalog-product-select';
import { CatalogAssetFields } from './catalog-asset-fields';
import { CatalogServiceFields } from './catalog-service-fields';
import { CatalogActivationFooter } from './catalog-activation-footer';

export const CatalogAssetForm: FC<CatalogAssetFormProps> = ({
  accountId,
  products,
  parentEquipments = [],
  selectedProductId,
  onProductChange,
  serialNumberInput,
  onSerialNumberChange,
  descriptionInput,
  onDescriptionChange,
  selectedServiceIds,
  onServiceIdsChange,
  onSubmit,
  actionState: state,
  actionPending: pending,
  onCancel,
  hasEligibleUse = false,
  disabled = false,
}) => {
  const [activateNow, setActivateNow] = useState(true);
  const {
    selectedProduct,
    isHardware,
    associatedServices,
    generalServices,
    availableHardwareProducts,
    hasInstalledEquipments,
  } = deriveCatalogFormState(products, parentEquipments, selectedProductId);
  const pricing = computeCatalogPricing({ products, selectedProduct, selectedServiceIds, hasEligibleUse, activateNow });
  const validation = computeValidation(
    selectedProduct,
    serialNumberInput,
    isHardware,
    pricing.hasHardwareStock,
  );
  const handleSubmit = createCatalogSubmitHandler(accountId, onSubmit);

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <input type="hidden" name="consumerAccountId" value={accountId} />

      <CatalogProductSelect
        accountId={accountId}
        selectedProductId={selectedProductId}
        onProductChange={onProductChange}
        disabled={disabled}
        hasInstalledEquipments={hasInstalledEquipments}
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
        activateNow={activateNow}
        onActivateNowChange={setActivateNow}
        disabled={disabled}
        pending={pending}
        isHardware={isHardware}
        selectedProductName={selectedProduct?.name ?? 'Nenhum produto selecionado.'}
        selectedServiceCount={selectedServiceIds.length}
        pricing={pricing}
        state={state}
        onCancel={onCancel}
      />
    </form>
  );
};
