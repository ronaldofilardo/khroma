'use client';

type DetailsRowProps = {
  readonly responseNotes?: string | null;
  readonly notes?: string | null;
  readonly targetOrgName?: string | null;
  readonly defaultTargetName: string;
  readonly isChild?: boolean;
};

export function IntegratorRequestDetailsRow({
  responseNotes,
  notes,
  targetOrgName,
  defaultTargetName,
  isChild = false,
}: DetailsRowProps) {
  const showTarget = Boolean(targetOrgName && targetOrgName !== defaultTargetName);

  return (
    <tr className="bg-[var(--surface-inset)]/60">
      <td
        colSpan={5}
        className={`py-2.5 pr-3 text-[11px] text-[var(--color-text-secondary)] ${
          isChild ? 'pl-8 border-l-2 border-[var(--status-info-border)]' : 'pl-3'
        }`}
      >
        <div className="flex flex-col gap-1">
          {responseNotes && (
            <p>
              <strong className="text-[var(--color-text-primary)]">Retorno do Gestor / Suporte:</strong>{' '}
              <span className="italic">{responseNotes}</span>
            </p>
          )}
          {notes && (
            <p>
              <strong className="text-[var(--color-text-primary)]">Observações do Pedido:</strong> {notes}
            </p>
          )}
          {showTarget && (
            <p>
              <strong className="text-[var(--color-text-primary)]">Destinatário:</strong> {targetOrgName}
            </p>
          )}
        </div>
      </td>
    </tr>
  );
}
