'use client';

import type { StockDetailContractDto } from '@/modules/equipment/server/stock-tracking-detail-types';
import { Heading } from '@/design-system/typography/heading';

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('pt-BR');

export function StockSerialContractsSection({
  contractHistory,
}: {
  readonly contractHistory: readonly StockDetailContractDto[];
}) {
  return (
    <section className="space-y-2">
      <Heading as="h3" variant="eyebrow" className="text-[var(--text-secondary)]">
        Instalação, Cliente & Serviços Vinculados ({contractHistory.length})
      </Heading>
      {contractHistory.length === 0 ? (
        <p className="text-xs text-[var(--color-text-muted)]">Ainda não vinculado a nenhum contrato de cliente.</p>
      ) : (
        <div className="space-y-2">
          {contractHistory.map((rec) => (
            <div key={rec.id} className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[var(--color-text-primary)]">
                  {rec.consumerName} {rec.isCurrent ? '(Atual)' : '(Histórico)'}
                </span>
                <span className="text-xs text-[var(--color-text-secondary)]">
                  {rec.status} · {rec.activationStatus}
                </span>
              </div>
              {rec.addressSnapshot && <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">{rec.addressSnapshot}</p>}
              {rec.installedAtIso && <p className="text-xs text-[var(--color-text-muted)]">Instalado em {fmtDate(rec.installedAtIso)}</p>}
              {rec.childServices.length > 0 && (
                <ul className="mt-1.5 space-y-0.5 border-t border-[var(--color-border-subtle)] pt-1.5 text-xs">
                  {rec.childServices.map((svc) => (
                    <li key={svc.id} className="flex justify-between">
                      <span>{svc.description}</span>
                      <span className="font-medium">{svc.status} · {svc.activationStatus}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
