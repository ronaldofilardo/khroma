import { redirect } from 'next/navigation';
import { getCachedSession } from '@/server/authenticate';
import { listOutboxEvents } from '@/modules/outbox/server/outbox-service';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';

export const metadata = { title: 'Integrações Externas & Outbox — KHROMA CRM' };

export default async function IntegracoesPage() {
  let session;
  try {
    session = await getCachedSession();
  } catch {
    redirect('/entrar');
  }

  if (session.role !== 'SUPORTE') {
    redirect('/painel');
  }

  const events = await listOutboxEvents(session);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Heading as="h1" variant="h2">
          Fila de Integrações Externas (Outbox)
        </Heading>
        <Text tone="secondary" className="mt-1">
          Envio transacional e seguro de cadastros mestres e atualizações para sistemas satélites (§6.12).
        </Text>
      </div>

      {/* Card Informativo de Pendência */}
      <div className="rounded-lg border border-[var(--border-default)] border-l-2 border-l-[var(--status-info-text)] bg-[var(--surface-card)] p-6 text-[var(--text-primary)]">
        <div className="flex items-center gap-2 text-base font-bold text-[var(--status-info-text)]">
          <span>Status da Fila: Pendência Registrada</span>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
          As integrações com os sistemas externos <strong>CRM Omni, Martes, MKT e Lux</strong> estão
          arquiteturalmente preparadas através da tabela transacional <code>outbox_events</code>.
          Conforme diretriz de escopo, os despachantes HTTP permanecem em espera até que os contratos de
          API, endpoints e credenciais de cada sistema sejam formalmente definidos pelo SUPORTE.
        </p>
        <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold">
          <span className="rounded border border-[var(--status-active-border)] bg-[var(--status-active-surface)] px-2.5 py-1 text-[var(--status-active-text)]">XEQMATE: Simulador Ativo</span>
          <span className="rounded border border-[var(--status-info-border)] bg-[var(--status-info-surface)] px-2.5 py-1 text-[var(--status-info-text)]">CRM Omni: Pendente</span>
          <span className="rounded border border-[var(--status-info-border)] bg-[var(--status-info-surface)] px-2.5 py-1 text-[var(--status-info-text)]">Martes: Pendente</span>
          <span className="rounded border border-[var(--status-info-border)] bg-[var(--status-info-surface)] px-2.5 py-1 text-[var(--status-info-text)]">MKT: Pendente</span>
          <span className="rounded border border-[var(--status-info-border)] bg-[var(--status-info-surface)] px-2.5 py-1 text-[var(--status-info-text)]">Lux: Pendente</span>
        </div>
      </div>

      {/* Tabela de Eventos de Outbox */}
      <div className="overflow-x-auto rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)]">
        <div className="border-b border-[var(--color-border-subtle)] p-4 font-bold text-sm text-[var(--color-text-primary)]">
          Eventos na Fila Transacional (Outbox)
        </div>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] text-xs font-semibold text-[var(--color-text-secondary)]">
            <tr>
              <th className="p-3">Data / Hora</th>
              <th className="p-3">Tipo de Evento</th>
              <th className="p-3">Sistema Alvo</th>
              <th className="p-3">Status</th>
              <th className="p-3">Tentativas</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border-subtle)]">
            {events.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-6 text-center text-[var(--color-text-secondary)] text-xs">
                  Nenhum evento registrado na fila de saída no momento.
                </td>
              </tr>
            ) : (
              events.map((evt) => (
                <tr key={evt.id} className="hover:bg-[var(--color-surface-subtle)] text-xs">
                  <td className="p-3 font-mono text-[var(--color-text-secondary)]">
                    {new Date(evt.createdAt).toLocaleString('pt-BR')}
                  </td>
                  <td className="p-3 font-semibold text-[var(--color-text-primary)]">{evt.eventType}</td>
                  <td className="p-3 text-[var(--status-info-text)] font-medium">{evt.targetSystem}</td>
                  <td className="p-3">
                    <span className="rounded bg-[var(--status-pending-surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--status-pending-text)]">
                      {evt.status}
                    </span>
                  </td>
                  <td className="p-3 font-mono text-[var(--color-text-secondary)]">{evt.attempts}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
