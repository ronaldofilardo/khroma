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
                <span className="text-xs font-mono text-gray-500">{doc.type}</span>
              </div>

              {latestVersion ? (
                <div className="mt-3 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-gray-700">Versão:</span>
                    <span className="font-mono bg-gray-100 px-1.5 py-0.5 rounded">{latestVersion.version}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                        latestVersion.status === 'VIGENTE'
                          ? 'bg-green-100 text-green-800'
                          : latestVersion.status === 'PENDENTE_VALIDACAO_JURIDICA'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {latestVersion.status}
                    </span>
                  </div>
                  <div className="mt-2 text-gray-600 line-clamp-3 bg-gray-50 p-2 rounded border border-gray-100 font-mono text-[11px]">
                    {latestVersion.content}
                  </div>
                </div>
              ) : (
                <div className="mt-3 text-xs text-gray-400">Nenhuma versão publicada ainda.</div>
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
