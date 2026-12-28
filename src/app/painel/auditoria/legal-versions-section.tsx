'use client';

import { useActionState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { initialFormState } from '@/lib/form-state';
import type { LegalDocumentVersionsDto } from '@/modules/compliance/server/legal-version-read-service';
import {
  createLegalVersionDraftAction,
  publishLegalVersionAction,
  returnLegalVersionAction,
  submitLegalVersionAction,
} from './legal-version-actions';
import { Heading } from '@/design-system/typography/heading';

const STATUS_LABELS: Record<string, string> = {
  RASCUNHO: 'Rascunho',
  PENDENTE_VALIDACAO_JURIDICA: 'Pendente jurídico',
  VIGENTE: 'Vigente',
  SUBSTITUIDA: 'Substituída',
};

function VersionActionButton({
  versionId,
  label,
  action,
}: {
  readonly versionId: string;
  readonly label: string;
  readonly action: typeof submitLegalVersionAction;
}) {
  const [state, formAction, pending] = useActionState(action, initialFormState);
  return (
    <form action={formAction} className="inline-flex items-center gap-1">
      <input type="hidden" name="versionId" value={versionId} />
      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        {pending ? 'Salvando…' : label}
      </Button>
      <FormFeedback ok={state.ok} message={state.message} />
    </form>
  );
}

export function LegalVersionsSection({ documents }: { readonly documents: readonly LegalDocumentVersionsDto[] }) {
  const [createState, createAction, creating] = useActionState(createLegalVersionDraftAction, initialFormState);

  return (
    <section className="flex flex-col gap-4 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4">
      <div>
        <Heading as="h2" variant="section">Versões de documentos jurídicos</Heading>
        <p className="text-xs text-[var(--text-secondary)]">Ciclo: Rascunho → Pendente jurídico → Vigente (rebaixa anterior para Substituída).</p>
      </div>

      {documents.length > 0 ? (
        <form action={createAction} className="grid gap-2 rounded-[var(--radius-md)] border border-[var(--border-default)] p-3 md:grid-cols-4">
          <select name="documentId" required className="rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface-card)] px-2 py-1.5 text-xs">
            {documents.map((doc) => <option key={doc.id} value={doc.id}>{doc.title}</option>)}
          </select>
          <input name="version" required maxLength={20} placeholder="Versão (ex: 2.0)" className="rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface-card)] px-2 py-1.5 text-xs" />
          <input name="content" required minLength={10} placeholder="Texto/conteúdo da versão" className="rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface-card)] px-2 py-1.5 text-xs" />
          <Button type="submit" size="sm" disabled={creating}>{creating ? 'Criando…' : 'Novo rascunho'}</Button>
          <div className="md:col-span-4"><FormFeedback ok={createState.ok} message={createState.message} /></div>
        </form>
      ) : null}

      <div className="flex flex-col gap-2">
        {documents.map((doc) => (
          <div key={doc.id} className="rounded-[var(--radius-md)] border border-[var(--border-default)] p-3">
            <div className="mb-2 text-sm font-medium text-[var(--text-primary)]">{doc.title} <span className="text-xs text-[var(--text-muted)]">({doc.type})</span></div>
            {doc.versions.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">Nenhuma versão cadastrada.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {doc.versions.map((ver) => (
                  <li key={ver.id} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span><strong>v{ver.version}</strong> · {STATUS_LABELS[ver.status] ?? ver.status}</span>
                    <span className="flex flex-wrap gap-2">
                      {ver.status === 'RASCUNHO' ? <VersionActionButton versionId={ver.id} label="Enviar p/ validação" action={submitLegalVersionAction} /> : null}
                      {ver.status === 'PENDENTE_VALIDACAO_JURIDICA' ? (
                        <>
                          <VersionActionButton versionId={ver.id} label="Retornar p/ rascunho" action={returnLegalVersionAction} />
                          <VersionActionButton versionId={ver.id} label="Publicar VIGENTE" action={publishLegalVersionAction} />
                        </>
                      ) : null}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
