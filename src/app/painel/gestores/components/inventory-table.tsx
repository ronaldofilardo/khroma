'use client';

import { ConsumerAssetGroup, type ConsumerGroupData } from './consumer-asset-group';

export function InventoryTable({
  groups,
}: {
  readonly groups: readonly ConsumerGroupData[];
}) {
  if (groups.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-[var(--color-border-subtle)] p-12 text-center text-sm text-[var(--color-text-muted)]">
        Nenhum equipamento ou serviço encontrado com os filtros aplicados.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {groups.map((group) => (
        <ConsumerAssetGroup key={group.consumerAccountId} group={group} />
      ))}
    </div>
  );
}
