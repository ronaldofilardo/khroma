'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { resolvePreferredConsumerAccountId } from '@/modules/equipment/domain/serial-consumer-prefill-rules';
import type { StockSerialDetailDto } from '@/modules/equipment/server/stock-tracking-detail-types';
import type { EquipmentRequestDto } from '../types';
import { Heading } from '@/design-system/typography/heading';

type OptionConsumer = { readonly id: string; readonly name: string };

type Props = {
  readonly detail: StockSerialDetailDto;
  readonly consumerAccounts: readonly OptionConsumer[];
  readonly requests?: readonly EquipmentRequestDto[];
  readonly onClose: () => void;
};

export function IntegratorSerialLinkFooter({ detail, consumerAccounts, requests = [], onClose }: Props) {
  const router = useRouter();
  const [selectedAccountId, setSelectedAccountId] = useState(
    () => resolvePreferredConsumerAccountId(detail.movements, requests, consumerAccounts),
  );

  if (detail.inventoryStatus === 'CONSIGNADO_INTEGRADOR') {
    const handleNavigate = () => {
      if (!selectedAccountId) return;
      const params = new URLSearchParams({
        tab: 'catalog',
        productId: detail.productId,
        serial: detail.serialNumber,
      });
      onClose();
      router.push(`/painel/consumidores/${selectedAccountId}?${params.toString()}`);
    };

    return (
      <section className="space-y-2.5 rounded-lg border border-[var(--status-info-border)] bg-[var(--status-info-surface)] p-3.5 text-xs">
        <Heading as="h3" variant="eyebrow" className="font-bold text-[var(--status-info-text)]">
          Próximo passo: Vincular a um Cliente e Solicitar Ativação
        </Heading>
        {consumerAccounts.length === 0 ? (
          <p className="text-[var(--text-secondary)]">
            Cadastre um cliente em{' '}
            <Link href="/painel/consumidores" onClick={onClose} className="font-semibold underline">
              Clientes
            </Link>{' '}
            para vincular este equipamento e solicitar o 1º boleto.
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Selecionar cliente para vínculo"
              value={selectedAccountId}
              onChange={(event) => setSelectedAccountId(event.target.value)}
              className="flex-1 min-w-[180px] rounded border border-[var(--border-default)] bg-[var(--surface-card)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
            >
              {consumerAccounts.map((acc) => (
                <option key={acc.id} value={acc.id}>{acc.name}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleNavigate}
              disabled={!selectedAccountId}
              className="rounded bg-[var(--accent-brand)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)] disabled:opacity-50"
            >
              Vincular ao Cliente
            </button>
          </div>
        )}
      </section>
    );
  }

  const currentContract = detail.contractHistory.find((entry) => entry.isCurrent);
  if (detail.inventoryStatus === 'INSTALADO' && currentContract && detail.lifecycleStage !== 'ACTIVE_AT_CLIENT') {
    return (
      <section className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] p-3 text-xs">
        <span className="font-semibold text-[var(--status-pending-text)]">
          Instalado em {currentContract.consumerName} — aguardando ativação / 1º boleto.
        </span>
        <Link
          href={`/painel/consumidores/${currentContract.consumerAccountId}`}
          onClick={onClose}
          className="rounded bg-[var(--accent-brand)] px-3 py-1.5 font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)]"
        >
          Abrir Conta do Cliente
        </Link>
      </section>
    );
  }

  return null;
}
