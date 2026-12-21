'use client';

export function LocationStatusText({
  hardwareCount,
  locatedCount,
  pendingCount,
  pendingReceivedCount,
  canManage,
}: {
  readonly hardwareCount: number;
  readonly locatedCount: number;
  readonly pendingCount: number;
  readonly pendingReceivedCount: number;
  readonly canManage: boolean;
}) {
  if (hardwareCount > 0) {
    return (
      <>
        <span className="text-[var(--status-active-text)]">{locatedCount} localizado(s)</span>
        {pendingCount > 0 && (
          <span className="text-[var(--status-pending-text)]">{pendingCount} aguardando check-in</span>
        )}
      </>
    );
  }
  if (pendingReceivedCount > 0) {
    return (
      <span className="font-medium text-[var(--status-info-text)]">
        {canManage
          ? `${pendingReceivedCount} equipamento(s) recebido(s) aguardando vínculo abaixo para liberar geolocalização`
          : `${pendingReceivedCount} equipamento(s) recebido(s) aguardando vínculo pelo Integrador`}
      </span>
    );
  }
  return <span className="text-[var(--text-muted)]">Nenhum equipamento vinculado</span>;
}
