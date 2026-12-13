import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { EquipmentItemDto } from '../types';

export function PendingRequestsAlert({
  requests,
  readyStock = [],
}: {
  readonly requests: readonly EquipmentRequestDto[];
  readonly readyStock?: readonly EquipmentItemDto[];
}) {
  if (requests.length === 0) return null;

  return (
    <div className="mb-4 rounded border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] p-2.5 text-xs text-[var(--status-pending-text)] flex flex-col gap-1">
      <div>
        <span className="font-bold">📌 Solicitação Pendente na Seção 4:</span> Este integrador solicitou:
      </div>
      <ul className="list-disc pl-4 space-y-0.5">
        {requests.map((req) => {
          const matching = readyStock.filter(
            (eq) => eq.product.id === req.product.id || eq.product.code === req.product.code,
          ).length;

          return (
            <li key={req.id}>
              <strong>{req.quantity}x {req.product.name}</strong> ({req.product.code}) —{' '}
              {matching === 0
                ? '0 em estoque deste modelo (seu estoque possui outros modelos)'
                : matching < req.quantity
                  ? `${matching} de ${req.quantity} em estoque (atendimento parcial disponível na Seção 4)`
                  : `${matching} disponíveis em estoque`}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
