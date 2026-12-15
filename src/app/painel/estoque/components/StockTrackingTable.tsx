'use client';

import type { StockTrackingPageDto } from '@/modules/equipment/server/stock-tracking-types';
import { StockTrackingRow } from './StockTrackingRow';

type Props = {
  readonly pageData: StockTrackingPageDto;
  readonly isLoading: boolean;
  readonly errorMessage: string | null;
  readonly onSelectSerial: (serialNumber: string) => void;
  readonly onSelectRequestCode?: (requestCode: string) => void;
  readonly onChangePage: (page: number) => void;
};

export function StockTrackingTable({
  pageData, isLoading, errorMessage, onSelectSerial, onSelectRequestCode, onChangePage,
}: Props) {
  return (
    <section className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-4 shadow-sm">
      {errorMessage && (
        <div role="alert" className="mb-3 rounded border border-[var(--status-danger-border)] bg-[var(--status-danger-surface)] px-3 py-2 text-xs text-[var(--status-danger-text)]">
          {errorMessage}
        </div>
      )}

      {isLoading && pageData.rows.length === 0 ? (
        <div className="space-y-2" aria-busy="true" aria-label="Carregando rastreamento de séries">
          {[1, 2, 3, 4, 5].map((idx) => (
            <div key={idx} className="h-14 w-full rounded bg-[var(--color-surface-subtle)]" />
          ))}
        </div>
      ) : pageData.rows.length === 0 ? (
        <div className="rounded border border-dashed border-[var(--color-border-subtle)] p-8 text-center text-xs text-[var(--color-text-muted)]">
          Nenhum equipamento encontrado para os filtros selecionados.
        </div>
      ) : (
        <div className={`overflow-x-auto ${isLoading ? 'opacity-60 transition-opacity' : ''}`}>
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--color-border-subtle)] text-[var(--color-text-secondary)]">
              <tr>
                <th className="py-2 pr-3 font-semibold">Série / Produto / Lote</th>
                <th className="py-2 pr-3 font-semibold">Tipo / Kit</th>
                <th className="py-2 pr-3 font-semibold">Etapa do Ciclo</th>
                <th className="py-2 pr-3 font-semibold">Localização & Envio</th>
                <th className="py-2 pr-3 font-semibold">Comodato</th>
                <th className="py-2 pr-3 font-semibold">Licença / Recorrência</th>
                <th className="py-2 font-semibold text-right">Jornada</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border-subtle)]">
              {pageData.rows.map((row) => (
                <StockTrackingRow
                  key={row.id}
                  record={row}
                  onSelectSerial={onSelectSerial}
                  onSelectRequestCode={onSelectRequestCode}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pageData.totalPages > 1 && (
        <div className="mt-3 flex items-center justify-between border-t border-[var(--color-border-subtle)] pt-3 text-xs text-[var(--color-text-secondary)]">
          <span>
            Página {pageData.page} de {pageData.totalPages} ({pageData.totalCount} séries)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pageData.page <= 1 || isLoading}
              onClick={() => onChangePage(pageData.page - 1)}
              className="rounded border border-[var(--color-border-subtle)] px-2.5 py-1 disabled:opacity-40"
            >
              Anterior
            </button>
            <button
              type="button"
              disabled={pageData.page >= pageData.totalPages || isLoading}
              onClick={() => onChangePage(pageData.page + 1)}
              className="rounded border border-[var(--color-border-subtle)] px-2.5 py-1 disabled:opacity-40"
            >
              Próxima
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
