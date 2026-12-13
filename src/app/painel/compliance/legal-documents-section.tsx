'use client';

import type { FormState } from '@/lib/form-state';
import type { DocumentItem } from './compliance-types';
import { LegalDocForm } from './legal-doc-form';

export function LegalDocumentsSection({
  documents,
  isSupport,
  docState,
  docAction,
  isDocPending,
}: {
  readonly documents: readonly DocumentItem[];
  readonly isSupport: boolean;
  readonly docState: FormState;
  readonly docAction: (payload: FormData) => void;
  readonly isDocPending: boolean;
}) {
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-lg font-bold text-[var(--color-text-primary)]">
        Documentos & Contratos Vigentes
      </h2>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {documents.map((doc) => {
          const latestVersion = doc.versions[0];
          return (
            <div
              key={doc.id}
              className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-5"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-[var(--color-text-primary)]">{doc.title}</h3>
                <span className="text-xs font-mono text-[var(--color-text-secondary)]">{doc.type}</span>
              </div>

              {latestVersion ? (
                <div className="mt-3 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-[var(--color-text-primary)]">Versão:</span>
                    <span className="font-mono bg-[var(--surface-subtle)] px-1.5 py-0.5 rounded">{latestVersion.version}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                        latestVersion.status === 'VIGENTE'
                          ? 'bg-[var(--status-active-surface)] text-[var(--status-active-text)]'
                          : latestVersion.status === 'PENDENTE_VALIDACAO_JURIDICA'
                            ? 'bg-[var(--status-pending-surface)] text-[var(--status-pending-text)]'
                            : 'bg-[var(--surface-subtle)] text-[var(--color-text-primary)]'
                      }`}
                    >
                      {latestVersion.status}
                    </span>
                  </div>
                  <div className="mt-2 text-[var(--color-text-secondary)] line-clamp-3 bg-[var(--surface-subtle)] p-2 rounded border border-[var(--border-subtle)] font-mono text-[11px]">
                    {latestVersion.content}
                  </div>
                </div>
              ) : (
                <div className="mt-3 text-xs text-[var(--color-text-muted)]">Nenhuma versão publicada ainda.</div>
              )}
            </div>
          );
        })}
      </div>

      {isSupport && (
        <LegalDocForm
          docState={docState}
          docAction={docAction}
          isDocPending={isDocPending}
        />
      )}
    </div>
  );
}
