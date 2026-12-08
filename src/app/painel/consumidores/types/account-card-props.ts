import type { AccountDto, ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { ServiceCheckboxItem } from '@/app/painel/consumidores/types/account-card';

/** Props dos componentes do card de conta e dos modais (Sprints C e D). */

export interface AssetRowProps {
  readonly asset: AccountDto['items'][number];
  readonly childCount?: number;
  readonly canManage?: boolean;
  readonly isChild?: boolean;
  readonly onEdit?: (asset: AccountDto['items'][number]) => void;
  readonly onDelete?: (asset: AccountDto['items'][number], childCount: number) => void;
  readonly onReplace?: (asset: AccountDto['items'][number]) => void;
  readonly onToggle?: (asset: AccountDto['items'][number]) => void;
  readonly onAssignSerial?: (asset: AccountDto['items'][number]) => void;
  readonly onRequestShipment?: (asset: AccountDto['items'][number]) => void;
}

export interface AccountCardHeaderProps {
  readonly account: AccountDto;
  readonly canManage: boolean;
  readonly showAccountName?: boolean;
  readonly onDueDayChange?: (accountId: string, dueDay: string) => void;
}

export interface AccountAssetsListProps {
  readonly items: readonly AccountDto['items'][number][];
  readonly canManage: boolean;
  readonly onEdit: (asset: AccountDto['items'][number]) => void;
  readonly onDelete: (asset: AccountDto['items'][number], childCount: number) => void;
  readonly onReplace: (asset: AccountDto['items'][number]) => void;
  readonly onAssignSerial: (asset: AccountDto['items'][number]) => void;
  readonly onRequestShipment: (asset: AccountDto['items'][number]) => void;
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
  readonly disabled?: boolean;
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
