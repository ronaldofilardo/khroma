import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCachedSession } from '@/server/authenticate';
import { getGestorConsumerSheet } from '@/modules/billing/server/gestor-consumer-sheet-read';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { AssetGpsBadge } from '@/app/painel/components/asset-gps-badge';
import { formatUpdatedAtPtBr } from '@/app/painel/components/gestor-health-semaphore-badge';
import { ConsumerInstallmentsTable } from './components/consumer-installments-table';

export const metadata = { title: 'Ficha do Cliente — KHROMA CRM' };

export default async function GestorConsumerSheetPage({
  params,
}: {
  readonly params: Promise<{ readonly integratorId: string; readonly consumerId: string }>;
}) {
  let session;
  try {
    session = await getCachedSession();
  } catch {
    redirect('/entrar');
  }
  if (session.role !== 'GESTOR' && session.role !== 'SUPORTE') {
    redirect('/painel');
  }

  const { integratorId, consumerId } = await params;
  const fallbackHref = session.role === 'GESTOR' ? '/painel/saude-financeira' : '/painel/gestores';

  let sheet;
  try {
    sheet = await getGestorConsumerSheet(session, integratorId, consumerId);
  } catch {
    redirect(fallbackHref);
  }

  const { consumer } = sheet;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <Link
            href={`/painel/gestores/integrador/${integratorId}?aba=clientes`}
            className="text-xs font-semibold text-[var(--accent-brand-text)] hover:underline"
          >
            ← Voltar para clientes de {sheet.integratorName}
          </Link>
          <Heading as="h1" variant="h2" className="mt-1">
            {consumer.name}
          </Heading>
          <Text tone="secondary" className="text-xs">
            Histórico de parcelas sem valores cobrados (somente identificação, prazos, status e origem).
          </Text>
        </div>
        <Text tone="muted" className="text-xs">
          Atualizado em {formatUpdatedAtPtBr(sheet.updatedAtIso)}
        </Text>
      </div>

      <section className="grid grid-cols-1 gap-4 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-5 text-xs sm:grid-cols-2 lg:grid-cols-4">
        <div><div className="text-[var(--text-muted)]">Documento</div><div className="mt-1 font-medium">{consumer.documentMasked}</div></div>
        <div><div className="text-[var(--text-muted)]">DDD</div><div className="mt-1 font-medium">{consumer.ddd ?? '—'}</div></div>
        <div><div className="text-[var(--text-muted)]">Licenças</div><div className="mt-1 font-medium">{consumer.licensesOn} ligada(s) · {consumer.licensesOff} desligada(s)</div></div>
        <div>
          <div className="text-[var(--text-muted)]">Instalação</div>
          <div className="mt-1">
            <AssetGpsBadge latitude={consumer.latitude} longitude={consumer.longitude} accuracyMeters={consumer.accuracyMeters} addressSnapshot={consumer.addressSnapshot} installedAt={consumer.installedAt} />
          </div>
        </div>
      </section>

      <ConsumerInstallmentsTable installments={sheet.installments} />
    </div>
  );
}
