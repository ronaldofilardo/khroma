/** Estado de formulário e utilitários de exibição do card de conta (Sprints C e D). */

export interface ValidationResult {
  readonly message: string;
  readonly tone: 'neutral' | 'success' | 'warning' | 'error';
}

export interface PriceBreakdown {
  readonly hardwarePrice: number;
  readonly servicesPrice: number;
  readonly totalMonthlyEstimate: number;
}

export interface ServiceCheckboxItem {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly currentPrice: number | null;
  readonly isAssociated?: boolean;
}

export interface LinkAssetModalState {
  readonly activeTab: 'kit' | 'catalog' | 'services' | 'non-khroma';
  readonly selectedProductId: string;
  readonly serialNumberInput: string;
  readonly descriptionInput: string;
  readonly selectedServiceIds: string[];
}

export interface CatalogFormData {
  readonly consumerAccountId: string;
  readonly productId: string;
  readonly description: string;
  readonly serialNumber: string;
  readonly serviceIds: string[];
  readonly parentItemId?: string;
  readonly marginPercent?: number;
  readonly includeProductsInMargin?: boolean;
  readonly contractTermMonths?: number;
  readonly activateImmediately?: boolean;
}

export interface NonKhromaFormData {
  readonly consumerAccountId: string;
  readonly name: string;
  readonly manufacturer: string;
  readonly serialNumber: string;
  readonly installationLocation: string;
  readonly serviceIds: readonly string[];
  readonly technicalRequirementConfirmed: boolean;
  readonly marginPercent?: number;
  readonly includeProductsInMargin?: boolean;
  readonly contractTermMonths?: number;
}

export interface EditAssetFormData {
  readonly itemId: string;
  readonly description: string;
  readonly serialNumber: string;
}

export interface DeleteAssetFormData {
  readonly itemId: string;
}
