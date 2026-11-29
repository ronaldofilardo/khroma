import type { FormState } from '@/lib/form-state';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { CatalogFormData } from '@/app/painel/consumidores/types/account-card';

/** Props do formulário de vínculo de ativo do catálogo (Sprint D). */
export interface CatalogAssetFormProps {
  readonly accountId: string;
  readonly products: readonly ProductOptionDto[];
  readonly parentEquipments?: readonly {
    readonly id: string;
    readonly description: string;
    readonly productLabel: string;
    readonly serialNumber?: string | null;
  }[];
  readonly selectedProductId: string;
  readonly onProductChange: (productId: string) => void;
  readonly serialNumberInput: string;
  readonly onSerialNumberChange: (value: string) => void;
  readonly descriptionInput: string;
  readonly onDescriptionChange: (value: string) => void;
  readonly selectedServiceIds: string[];
  readonly onServiceIdsChange: (ids: string[]) => void;
  readonly onSubmit: (data: CatalogFormData) => void;
  readonly actionState: FormState;
  readonly actionPending: boolean;
  readonly onCancel: () => void;
  readonly hasEligibleUse?: boolean;
  readonly disabled?: boolean;
}
