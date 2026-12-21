'use client';

import { useActionState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { initialFormState } from '@/lib/form-state';
import type { GuardianLinkDto } from '@/modules/compliance/server/guardian-link-read-service';
import {
  createGuardianLinkAction,
  revokeGuardianLinkAction,
  verifyGuardianLinkAction,
} from './guardian-link-actions';

const STAGE_LABELS: Record<string, string> = {
  PENDENTE_VERIFICACAO: 'Pendente verificação',
  ATIVO_VERIFICADO: 'Ativo verificado',
  REVOGADO: 'Revogado',
};

function LinkActionButton({
  linkId,
  label,
  action,
}: {
  readonly linkId: string;
  readonly label: string;
  readonly action: typeof verifyGuardianLinkAction;
}) {
  const [state, formAction, pending] = useActionState(action, initialFormState);
  return (
    <form action={formAction} className="inline-flex items-center gap-1">
      <input type="hidden" name="linkId" value={linkId} />
      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        {pending ? 'Salvando…' : label}
      </Button>
      <FormFeedback ok={state.ok} message={state.message} />
    </form>
  );
}

export function GuardianLinksSection({ links }: { readonly links: readonly GuardianLinkDto[] }) {
  const [createState, createAction, creating] = useActionState(createGuardianLinkAction, initialFormState);

  return (
    <section className="flex flex-col gap-4 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4">
      <div>
        <h2 className="text-base font-semibold text-[var(--text-primary)]">Vínculos de responsáveis legais (menores)</h2>
        <p className="text-xs text-[var(--text-secondary)]">Documentos armazenados criptografados e exibidos mascarados (LGPD).</p>
      </div>

      <form action={createAction} className="grid gap-2 rounded-[var(--radius-md)] border border-[var(--border-default)] p-3 md:grid-cols-3">
        <input name="minorFullName" required placeholder="Nome do menor" className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-page)] px-2 py-1.5 text-xs" />
        <input name="minorDocument" required placeholder="CPF do menor" className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-page)] px-2 py-1.5 text-xs" />
        <select name="relation" required className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-page)] px-2 py-1.5 text-xs">
          <option value="PAI">Pai</option>
          <option value="MAE">Mãe</option>
          <option value="TUTOR_LEGAL">Tutor legal</option>
        </select>
        <input name="guardianFullName" required placeholder="Nome do responsável" className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-page)] px-2 py-1.5 text-xs" />
        <input name="guardianDocument" required placeholder="CPF do responsável" className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-page)] px-2 py-1.5 text-xs" />
        <Button type="submit" size="sm" disabled={creating}>{creating ? 'Salvando…' : 'Registrar vínculo'}</Button>
        <div className="md:col-span-3"><FormFeedback ok={createState.ok} message={createState.message} /></div>
      </form>

      {links.length === 0 ? (
        <p className="text-xs text-[var(--text-muted)]">Nenhum vínculo cadastrado.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {links.map((link) => (
            <li key={link.id} className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--border-default)] p-3 text-xs">
              <span>
                <strong>{link.minorFullName}</strong> ({link.minorDocumentMasked ?? '—'}) · Resp.: {link.guardianFullName} ({link.guardianDocumentMasked ?? '—'}) · {link.relation} · {STAGE_LABELS[link.stage] ?? link.stage}
              </span>
              <span className="flex flex-wrap gap-2">
                {link.stage === 'PENDENTE_VERIFICACAO' ? <LinkActionButton linkId={link.id} label="Verificar" action={verifyGuardianLinkAction} /> : null}
                {link.active ? <LinkActionButton linkId={link.id} label="Revogar" action={revokeGuardianLinkAction} /> : null}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
