import type { AccountDto, ProductOptionDto } from '@/app/painel/consumidores/dto';

export interface DueDayOption {
  readonly value: string;
  readonly label: string;
}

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
  readonly activeTab: 'combo' | 'catalog' | 'non-khroma';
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
  readonly status: 'LIGADO' | 'DESLIGADO';
  readonly parentItemId?: string;
}

export interface NonKhromaFormData {
  readonly consumerAccountId: string;
  readonly name: string;
  readonly manufacturer: string;
  readonly suggestedCode: string;
  readonly serialNumber: string;
  readonly installationLocation: string;
  readonly serviceId: string;
  readonly description: string;
}

export interface EditAssetFormData {
  readonly itemId: string;
  readonly description: string;
  readonly serialNumber: string;
}

export interface DeleteAssetFormData {
  readonly itemId: string;
}

export interface AssetRowProps {
  readonly asset: AccountDto['items'][number];
  readonly childCount?: number;
  readonly canManage?: boolean;
  readonly isChild?: boolean;
  readonly onEdit?: (asset: AccountDto['items'][number]) => void;
  readonly onDelete?: (asset: AccountDto['items'][number], childCount: number) => void;
  readonly onReplace?: (asset: AccountDto['items'][number]) => void;
  readonly onToggle?: (asset: AccountDto['items'][number]) => void;
}

export interface AccountCardHeaderProps {
  readonly account: AccountDto;
  readonly canManage: boolean;
  readonly onDueDayChange?: (accountId: string, dueDay: string) => void;
}

export interface AccountAssetsListProps {
  readonly items: readonly AccountDto['items'][number][];
  readonly canManage: boolean;
  readonly onEdit: (asset: AccountDto['items'][number]) => void;
  readonly onDelete: (asset: AccountDto['items'][number], childCount: number) => void;
  readonly onReplace: (asset: AccountDto['items'][number]) => void;
  readonly onToggle: (asset: AccountDto['items'][number]) => void;
}

export interface LinkAssetModalProps {
  readonly account: AccountDto;
  readonly products: readonly ProductOptionDto[];
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly onSuccess?: () => void;
}

export interface EditAssetModalProps {
  readonly asset: AccountDto['items'][number] | null;
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly onSuccess?: () => void;
}

export interface ConfirmDeleteModalProps {
  readonly asset: AccountDto['items'][number] | null;
  readonly childCount: number;
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly onSuccess?: () => void;
}

export interface ValidationPanelProps {
  readonly message: string;
  readonly tone: 'neutral' | 'success' | 'warning' | 'error';
  readonly price?: string;
}

export interface ServiceCheckboxListProps {
  readonly services: readonly ServiceCheckboxItem[];
  readonly selectedIds: readonly string[];
  readonly onChange: (ids: string[]) => void;
  readonly label: string;
  readonly showPrice?: boolean;
}

export interface ModalBaseProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly title: string;
  readonly description?: string;
  readonly size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '5xl';
  readonly children: React.ReactNode;
  readonly footer?: React.ReactNode;
}