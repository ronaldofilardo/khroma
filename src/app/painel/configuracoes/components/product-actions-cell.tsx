'use client';

import { Button } from '@/design-system/primitives/button';
import { CRM_APP_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';
import type { ProductDto } from '@/app/painel/configuracoes/dto';

export function ProductActionsCell({
  product,
  showDetails,
  onEdit,
  onToggleDetails,
  onToggleActive,
  onDelete,
}: {
  readonly product: ProductDto;
  readonly showDetails: boolean;
  readonly onEdit: (product: ProductDto) => void;
  readonly onToggleDetails: () => void;
  readonly onToggleActive: (product: ProductDto) => void;
  readonly onDelete: (product: ProductDto) => void;
}) {
  const isSystemManaged = product.code === CRM_APP_SERVICE_CODE;
  const protectedTitle = isSystemManaged
    ? 'Licença básica do CRM gerenciada automaticamente pelo sistema.'
    : undefined;

  return (
    <td className="py-3 px-3 text-right">
      <div className="flex flex-wrap items-center justify-end gap-1.5">
        <Button size="sm" onClick={() => onEdit(product)} className="text-xs">
          Editar
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={isSystemManaged}
          title={protectedTitle}
          onClick={() => onToggleActive(product)}
          className="text-xs"
        >
          {product.active ? 'Inativar' : 'Ativar'}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={isSystemManaged}
          title={protectedTitle}
          onClick={() => onDelete(product)}
          className="text-xs border-[var(--status-danger-border)] text-[var(--status-danger-text)] hover:bg-[var(--status-danger-surface)]"
        >
          Deletar
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={onToggleDetails}
          className="text-xs"
        >
          {showDetails ? 'Ocultar' : 'Detalhes'}
        </Button>
      </div>
    </td>
  );
}
