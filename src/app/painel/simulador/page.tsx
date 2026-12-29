import { redirect } from 'next/navigation';
import { getCachedSession } from '@/server/authenticate';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { listSimulatorCatalogOptions } from '@/modules/equipment/server/simulator-catalog-read';
import { listSimulatorTargetAccounts } from '@/modules/equipment/server/xeqmate-simulator-accounts-read';
import { listXeqmateOutboxSignals } from '@/modules/outbox/server/outbox-service';
import { listProcessorUsers } from '@/modules/hierarchy/server/processor-user-service';
import type { XeqmateSignalEnvelope } from '@/modules/equipment/domain/xeqmate-envelope-types';
import { SimulatorTabs } from './components/SimulatorTabs';
import { ProcessorUsersCard } from './components/ProcessorUsersCard';
import type { XeqmateFeedEntry } from './components/XeqmateSignalFeed';

export const metadata = {
  title: 'Simulador & Conector Lógico XEQMATE',
};

export default async function SimuladorPage() {
  let session;
  try {
    session = await getCachedSession();
  } catch {
    redirect('/entrar');
  }

  if (session.role !== 'SUPORTE') {
    redirect('/painel');
  }

  const [products, rawSignals, targetAccounts, processorUsers] = await Promise.all([
    listSimulatorCatalogOptions(session),
    listXeqmateOutboxSignals(session),
    listSimulatorTargetAccounts(session),
    listProcessorUsers(session),
  ]);

  const signals: XeqmateFeedEntry[] = rawSignals.map((evt) => ({
    id: evt.id,
    eventType: evt.eventType,
    status: evt.status,
    createdAt: evt.createdAt.toISOString(),
    envelope: (evt.payload as XeqmateSignalEnvelope | null) ?? null,
  }));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Heading as="h1" variant="h2">
          Conector Lógico &amp; Simulador XEQMATE
        </Heading>
        <Text tone="secondary" className="mt-1">
          O parceiro XEQMATE processa e exibe as imagens apenas enquanto o CRM Khroma autorizar a licença e o comodato do cliente.
        </Text>
      </div>
      <div className="rounded-lg border border-[var(--border-default)] border-l-2 border-l-[var(--status-pending-text)] bg-[var(--surface-card)] p-4 text-xs leading-relaxed text-[var(--text-secondary)]">
        <strong className="text-[var(--status-pending-text)]">Arquitetura Híbrida (Push + Pull):</strong> Ao ativar licença, liberar pelo simulador, quitar fechamento (total ou parcial) ou bloquear conta/integrador, o CRM grava o sinal assinado no Outbox para a XEQMATE e disponibiliza o endpoint <code>GET /api/v1/entitlements/verify</code> com janela TTL.
      </div>
      <SimulatorTabs products={products} signals={signals} targetAccounts={targetAccounts} canViewFeed />
      <ProcessorUsersCard users={processorUsers} />
    </div>
  );
}
