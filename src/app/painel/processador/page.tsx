import { redirect } from 'next/navigation';
import { getCachedSession } from '@/server/authenticate';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import {
  listProcessorOutboxFeed,
  listProcessorSignalAccounts,
} from '@/modules/equipment/server/processor-signal-read';
import { XeqmateSignalFeed } from '@/app/painel/simulador/components/XeqmateSignalFeed';
import { ProcessorToggleTable } from './components/ProcessorToggleTable';

export const metadata = {
  title: 'Simulador de Sinal — Processador',
};

export default async function ProcessadorPage() {
  let session;
  try {
    session = await getCachedSession();
  } catch {
    redirect('/entrar');
  }

  if (session.role !== 'PROCESSADOR') {
    redirect('/painel');
  }

  const [accounts, signals] = await Promise.all([
    listProcessorSignalAccounts(session),
    listProcessorOutboxFeed(session),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Heading as="h1" variant="h2">
          Simulador de Sinal — Perfil Processador
        </Heading>
        <Text tone="secondary" className="mt-1">
          A plataforma Khroma informa apenas a adimplência de comodato e mensalidade. Utilize o toggle abaixo para liberar ou cortar manualmente o sinal de teste para cada cliente.
        </Text>
      </div>

      <div className="rounded-lg border border-[var(--border-default)] border-l-2 border-l-[var(--status-info-text)] bg-[var(--surface-card)] p-4 text-xs leading-relaxed text-[var(--text-secondary)]">
        <strong className="text-[var(--status-info-text)]">Modo Simulação (Pré-Integração):</strong> Nenhum dado financeiro ou imagem trafega neste painel. Cada acionamento do toggle grava um pulso assinado na fila de sinais e atualiza imediatamente o status visível na plataforma.
      </div>

      <ProcessorToggleTable accounts={accounts} />
      <XeqmateSignalFeed signals={signals} />
    </div>
  );
}
