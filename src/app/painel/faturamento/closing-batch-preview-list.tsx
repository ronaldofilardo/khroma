import { Text } from '@/design-system/typography/text';
import type { ClosingBatchPreview } from '@/modules/billing/server/closing-batch-preview-service';

export function ClosingBatchPreviewList({ preview }: { readonly preview: ClosingBatchPreview }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 text-xs">
      <div className="rounded border border-[var(--color-border-subtle)] p-3">
        <div className="mb-2 font-semibold text-[var(--status-active-text)]">
          Elegíveis para geração ({preview.eligible.length})
        </div>
        {preview.eligible.length === 0 ? (
          <Text tone="muted">Nenhum integrador elegível no momento.</Text>
        ) : (
          <ul className="space-y-1">
            {preview.eligible.map((entry) => (
              <li key={entry.integratorId} className="flex justify-between">
                <span>{entry.name}</span>
                <span className="text-[var(--text-muted)]">
                  Dia {entry.settlementDay} · v{(entry.currentVersion ?? 0) + 1}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="rounded border border-[var(--color-border-subtle)] p-3">
        <div className="mb-2 font-semibold text-[var(--status-warning-text)]">
          Impedidos / Bloqueados ({preview.blocked.length})
        </div>
        {preview.blocked.length === 0 ? (
          <Text tone="muted">Nenhum impedimento encontrado.</Text>
        ) : (
          <ul className="space-y-1">
            {preview.blocked.map((entry) => (
              <li key={entry.integratorId}>
                <strong>{entry.name}:</strong> {entry.reason}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
