'use client';

import { Button } from '@/design-system/primitives/button';
import type { ProductDto } from '@/app/painel/configuracoes/dto';

export function ProductActionsCell({
  product,
  showDetails,
  onEdit,
  onToggleDetails,
}: {
  readonly product: ProductDto;
  readonly showDetails: boolean;
  readonly onEdit: (product: ProductDto) => void;
  readonly onToggleDetails: () => void;
}) {
  return (
    <td className="py-3 px-3 text-right">
      <div className="flex items-center justify-end gap-1.5">
        <Button size="sm" onClick={() => onEdit(product)} className="text-xs">
          Editar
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
