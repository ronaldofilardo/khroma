'use client';

import type { PendingReceivedEquipmentDto } from '@/app/painel/consumidores/received-equipment-dto';
import { Heading } from '@/design-system/typography/heading';

type Props = {
  readonly equipments: readonly PendingReceivedEquipmentDto[];
  readonly canManage: boolean;
  readonly onSelectEquipment: (record: PendingReceivedEquipmentDto) => void;
};

export function PendingReceivedEquipmentBanner({
  equipments,
  canManage,
  onSelectEquipment,
}: Props) {
  if (equipments.length === 0) return null;

  return (
    <section
      aria-label="Equipamentos recebidos aguardando vínculo"
      className="flex flex-col gap-2.5 rounded-lg border border-[var(--status-info-border)] bg-[var(--status-info-surface)] p-3.5 text-xs"
    >
      <div className="flex flex-col gap-0.5">
        <Heading as="h3" variant="eyebrow" className="font-bold text-[var(--status-info-text)]">
          Equipamentos recebidos para este cliente aguardando vínculo ({equipments.length})
        </Heading>
        <p className="text-xs text-[var(--text-secondary)]">
          {canManage
            ? 'Vincule cada equipamento abaixo para liberar o registro de geolocalização e a ativação da licença.'
            : 'Estes equipamentos já foram recebidos pelo Integrador e aguardam vínculo à conta.'}
        </p>
      </div>

      <ul className="flex flex-col gap-2">
        {equipments.map((record) => {
          const camCount = record.bundleComponentSerials.length;
          const isAssignExisting = Boolean(record.targetContractItemId);
          return (
            <li
              key={record.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border-default)] bg-[var(--surface-card)] px-3 py-2"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-[var(--status-info-surface)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--status-info-text)]">
                  S/N: {record.serialNumber}
                </span>
                <span className="font-semibold text-[var(--text-primary)]">
                  {record.productCode} — {record.productName}
                </span>
                {record.requestCode && (
                  <span className="font-mono text-xs text-[var(--text-muted)]">
                    ({record.requestCode})
                  </span>
                )}
                {camCount > 0 && (
                  <span className="rounded border border-[var(--status-active-border)] bg-[var(--status-active-surface)] px-1.5 py-0.5 text-xs font-semibold text-[var(--status-active-text)]">
                    +{camCount} câmera(s): {record.bundleComponentSerials.join(', ')}
                  </span>
                )}
              </div>

              {canManage ? (
                <button
                  type="button"
                  onClick={() => onSelectEquipment(record)}
                  className="rounded bg-[var(--accent-brand)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)]"
                >
                  {isAssignExisting ? 'Atribuir S/N ao ativo' : 'Vincular agora ↓'}
                </button>
              ) : (
                <span className="rounded bg-[var(--surface-subtle)] px-2 py-1 text-xs font-medium text-[var(--text-muted)]">
                  Aguardando vínculo pelo Integrador
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
