import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import type { AcceptanceAuditRecord } from '@/modules/compliance/server/acceptance-audit-service';
import { LEGAL_DOCUMENT_TYPE_OPTIONS } from './legal-doc-options';

const TYPE_LABEL: Readonly<Record<string, string>> = Object.fromEntries(
  LEGAL_DOCUMENT_TYPE_OPTIONS.map((option) => [option.value, option.label]),
);

const DATE_FORMATTER = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'medium',
  timeZone: 'America/Sao_Paulo',
});

function formatAcceptedAt(isoDate: string): string {
  return DATE_FORMATTER.format(new Date(isoDate));
}

/** Trilha auditável de aceites eletrônicos registrados para o SUPORTE. */
export function AcceptanceAuditTable({ records }: { readonly records: readonly AcceptanceAuditRecord[] }) {
  return (
    <section className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-6">
      <div className="mb-4 flex flex-col gap-1">
        <Heading as="h2" variant="h3">Histórico de aceites (auditoria)</Heading>
        <Text tone="secondary" variant="body-small">
          Últimos {records.length} aceites registrados com data/hora, IP, selo HMAC e snapshot comercial.
        </Text>
      </div>
      {records.length === 0 ? (
        <div className="rounded border border-dashed p-6 text-center text-sm text-[var(--color-text-secondary)]">
          Nenhum aceite eletrônico registrado até o momento.
        </div>
      ) : (
        <div className="overflow-x-auto rounded border bg-[var(--surface-card)]">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-[var(--surface-subtle)] text-xs font-semibold text-[var(--color-text-primary)] uppercase">
              <tr>
                <th className="p-3">Data / Hora</th>
                <th className="p-3">Usuário</th>
                <th className="p-3">Organização / Papel</th>
                <th className="p-3">Documento</th>
                <th className="p-3">IP</th>
                <th className="p-3">Prova</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-strong)]">
              {records.map((record) => (
                <tr key={record.id} className="hover:bg-[var(--surface-subtle)]">
                  <td className="p-3 whitespace-nowrap font-mono text-xs">
                    {formatAcceptedAt(record.acceptedAt)}
                  </td>
                  <td className="p-3">
                    {record.userName}
                    <div className="text-xs text-[var(--color-text-secondary)]">{record.subjectEmail}</div>
                  </td>
                  <td className="p-3">
                    {record.organizationName}
                    <div className="text-xs text-[var(--color-text-secondary)]">{record.userRole}</div>
                  </td>
                  <td className="p-3">
                    {TYPE_LABEL[record.documentType] ?? record.documentTitle}
                    <div className="text-xs text-[var(--color-text-secondary)]">v{record.documentVersion}</div>
                  </td>
                  <td className="p-3 font-mono text-xs">{record.ipAddress ?? '—'}</td>
                  <td className="p-3 font-mono text-xs">
                    {record.proofHmacShort ? `HMAC ${record.proofHmacShort}…` : 'Sem selo'}
                    {record.hasCommercialSnapshot ? (
                      <div className="font-sans text-[11px] text-[var(--status-active-text)]">
                        Snapshot comercial congelado
                      </div>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
