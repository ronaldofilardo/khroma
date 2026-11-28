import { redirect } from 'next/navigation';
import { authenticateRequest } from '@/server/authenticate';
import { listOutboxEvents } from '@/modules/outbox/server/outbox-service';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';

export const metadata = { title: 'Integrações Externas & Outbox — KHROMA CRM' };

export default async function IntegracoesPage() {
  let session;
  try {
    session = await authenticateRequest();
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
      <div className="rounded-lg border border-blue-200 bg-blue-50 p-6 text-blue-900 shadow-sm">
        <div className="flex items-center gap-2 font-bold text-base">
          <span>ℹ️</span>
          <span>Status da Fila: Pendência Registrada</span>
        </div>
        <p className="mt-2 text-sm text-blue-800 leading-relaxed">
          As integrações com os sistemas externos <strong>CRM Omni, Martes, MKT e Lux</strong> estão
          arquiteturalmente preparadas através da tabela transacional <code>outbox_events</code>.
          Conforme diretriz de escopo, os despachantes HTTP permanecem em espera até que os contratos de
          API, endpoints e credenciais de cada sistema sejam formalmente definidos pelo SUPORTE.
        </p>
        <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold">
          <span className="rounded bg-blue-200 px-2.5 py-1 text-blue-900">CRM Omni: Pendente</span>
          <span className="rounded bg-blue-200 px-2.5 py-1 text-blue-900">Martes: Pendente</span>
          <span className="rounded bg-blue-200 px-2.5 py-1 text-blue-900">MKT: Pendente</span>
          <span className="rounded bg-blue-200 px-2.5 py-1 text-blue-900">Lux: Pendente</span>
        </div>
      </div>

      {/* Tabela de Eventos de Outbox */}
      <div className="overflow-x-auto rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)]">
        <div className="border-b border-[var(--color-border-subtle)] p-4 font-bold text-sm text-[var(--color-text-primary)]">
          Eventos na Fila Transacional (Outbox)
        </div>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] text-xs font-semibold text-gray-600">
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
                <td colSpan={5} className="p-6 text-center text-gray-500 text-xs">
                  Nenhum evento registrado na fila de saída no momento.
                </td>
              </tr>
            ) : (
              events.map((evt) => (
                <tr key={evt.id} className="hover:bg-[var(--color-surface-subtle)] text-xs">
                  <td className="p-3 font-mono text-gray-500">
                    {new Date(evt.createdAt).toLocaleString('pt-BR')}
                  </td>
                  <td className="p-3 font-semibold text-[var(--color-text-primary)]">{evt.eventType}</td>
                  <td className="p-3 text-blue-700 font-medium">{evt.targetSystem}</td>
                  <td className="p-3">
                    <span className="rounded bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                      {evt.status}
                    </span>
                  </td>
                  <td className="p-3 font-mono text-gray-600">{evt.attempts}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
