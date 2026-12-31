'use client';

export type PortfolioRequestRowDto = {
  readonly id: string;
  readonly requestCode: string;
  readonly integratorName: string;
  readonly productLabel: string;
  readonly quantity: number;
  readonly fulfilledCount: number;
  readonly destination: string;
  readonly status: string;
  readonly consumerName: string | null;
  readonly createdAtIso: string;
};

const DEST_LABELS: Record<string, string> = {
  GESTOR_DISTRIBUIDOR: 'Distribuidor',
  SUPORTE_CENTRAL: 'Suporte Central',
};

export function GestorPortfolioRequestsTable({
  requests,
  onSelectRequestCode,
}: {
  readonly requests: readonly PortfolioRequestRowDto[];
  readonly onSelectRequestCode: (code: string) => void;
}) {
  if (requests.length === 0) {
    return (
      <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6 text-center text-xs text-[var(--color-text-secondary)]">
        Nenhum pedido registrado pelos integradores da sua carteira até o momento.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)]">
      <table className="w-full text-left text-xs">
        <thead className="border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] text-[var(--color-text-secondary)]">
          <tr>
            <th className="px-3 py-2.5 font-semibold">Pedido</th>
            <th className="px-3 py-2.5 font-semibold">Integrador</th>
            <th className="px-3 py-2.5 font-semibold">Produto</th>
            <th className="px-3 py-2.5 font-semibold text-center">Atendido</th>
            <th className="px-3 py-2.5 font-semibold">Destino</th>
            <th className="px-3 py-2.5 font-semibold">Cliente</th>
            <th className="px-3 py-2.5 font-semibold">Status</th>
            <th className="px-3 py-2.5 font-semibold">Data</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--color-border-subtle)]">
          {requests.map((req) => (
            <tr key={req.id} className="hover:bg-[var(--color-surface-subtle)]">
              <td className="px-3 py-2.5 font-mono">
                <button
                  type="button"
                  onClick={() => onSelectRequestCode(req.requestCode)}
                  className="font-semibold text-[var(--accent-brand-text)] hover:underline"
                >
                  {req.requestCode}
                </button>
              </td>
              <td className="px-3 py-2.5 font-medium text-[var(--color-text-primary)]">{req.integratorName}</td>
              <td className="px-3 py-2.5 text-[var(--color-text-secondary)]">{req.productLabel}</td>
              <td className="px-3 py-2.5 text-center tabular-nums">{req.fulfilledCount}/{req.quantity}</td>
              <td className="px-3 py-2.5">{DEST_LABELS[req.destination] ?? req.destination}</td>
              <td className="px-3 py-2.5 text-[var(--color-text-secondary)]">{req.consumerName ?? '—'}</td>
              <td className="px-3 py-2.5 font-semibold">{req.status}</td>
              <td className="px-3 py-2.5 tabular-nums text-[var(--color-text-secondary)]">
                {new Date(req.createdAtIso).toLocaleDateString('pt-BR')}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
