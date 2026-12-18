'use client';

import type { KitEquipmentDraft } from './KitEquipmentDraft';

export function KitLogisticsNotice({
  members,
}: {
  readonly members: readonly KitEquipmentDraft[];
}) {
  const inStockCount = members.filter((entry) => entry.kind === 'catalog').length;
  const thirdPartyCount = members.filter((entry) => entry.kind === 'thirdParty').length;
  const toRequestCount = members
    .filter((entry) => entry.kind === 'catalogRequest')
    .reduce((sum, entry) => sum + Math.max(1, entry.quantity), 0);

  if (toRequestCount === 0) return null;

  return (
    <div className="rounded-lg border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] p-3 text-xs text-[var(--status-pending-text)] space-y-1">
      <p className="font-bold">
        Prévia Logística: {toRequestCount} equipamento(s) serão salvos no kit aguardando solicitação
      </p>
      <p className="text-[11px]">
        {inStockCount > 0 ? `${inStockCount} do estoque consignado` : 'Nenhum do estoque consignado'}
        {thirdPartyCount > 0 ? ` · ${thirdPartyCount} de terceiro(s)` : ''}
        {` · ${toRequestCount} equipamento(s) para revisão antes de pedir ao Gestor/Suporte.`}
      </p>
      <p className="text-[11px]">
        Após salvar o kit, revise ou edite os equipamentos e clique em &quot;Solicitar equipamentos&quot; quando estiver pronto.
      </p>
    </div>
  );
}
