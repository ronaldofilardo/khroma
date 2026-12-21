import type { FormEvent } from 'react';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import { CRM_APP_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';
import type { CatalogFormData } from '@/app/painel/consumidores/types/account-card';

type ParentEquipmentOption = {
  readonly id: string;
  readonly description: string;
  readonly productLabel: string;
  readonly serialNumber?: string | null;
};

/** Listas derivadas da seleção atual no formulário de catálogo. */
export function deriveCatalogFormState(
  products: readonly ProductOptionDto[],
  parentEquipments: readonly ParentEquipmentOption[],
  selectedProductId: string,
) {
  const selectedProduct = products.find((product) => product.id === selectedProductId);
  const isHardware = selectedProduct?.isHardware ?? false;
  const associatedServices = (selectedProduct?.associatedServices ?? []).filter(
    (srv) => srv.code !== CRM_APP_SERVICE_CODE,
  );
  const generalServices = products.filter(
    (product) => !product.isHardware && product.code !== CRM_APP_SERVICE_CODE,
  );
  const availableHardwareProducts = products.filter(
    (product) => product.isHardware && (product.availableSerials?.length ?? 0) > 0,
  );
  const hasInstalledEquipments = parentEquipments.length > 0;

  return {
    selectedProduct,
    isHardware,
    associatedServices,
    generalServices,
    availableHardwareProducts,
    hasInstalledEquipments,
  };
}

/** Monta o payload do formulário a partir do `FormData` enviado. */
export function createCatalogSubmitHandler(
  accountId: string,
  onSubmit: (data: CatalogFormData) => void,
) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const rawMargin = formData.get('marginPercent');
    const marginPercent = rawMargin !== null && String(rawMargin) !== '' ? Number(rawMargin) : undefined;
    const rawTerm = formData.get('contractTermMonths');
    const contractTermMonths = rawTerm !== null && String(rawTerm) !== '' ? Number(rawTerm) : undefined;
    onSubmit({
      consumerAccountId: accountId,
      productId: formData.get('productId') as string,
      description: formData.get('description') as string,
      serialNumber: formData.get('serialNumber') as string,
      serviceIds: formData.getAll('serviceIds') as string[],
      parentItemId: (formData.get('parentItemId') as string) || undefined,
      marginPercent,
      includeProductsInMargin: formData.get('includeProductsInMargin') === 'true',
      contractTermMonths,
      activateImmediately: formData.get('activateImmediately') === 'true',
    });
  };
}
