import type { EquipmentItemDto } from '../types';

export function IntegratorStockCard({ equipmentList }: { readonly equipmentList: readonly EquipmentItemDto[] }) {
  const stockEquipments = equipmentList.filter(
    (equipment) => equipment.status === 'CONSIGNADO_INTEGRADOR' && !equipment.currentConsumerAccount,
  );

  return (
    <section className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6 shadow-sm">
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-[var(--color-text-primary)]">
            2. Estoque Consignado Disponível (Em Mãos)
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Equipamentos recebidos sob sua posse prontos para instalação e ativação em clientes.
          </p>
        </div>
        <span className="rounded bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 text-xs font-bold text-emerald-400 self-start sm:self-auto">
          {stockEquipments.length} Equipamento(s) Disponível(is)
        </span>
      </div>

      {stockEquipments.length === 0 ? (
        <div className="rounded border border-dashed border-[var(--color-border-subtle)] p-6 text-center text-xs text-[var(--color-text-muted)]">
          Nenhum equipamento disponível em seu estoque consignado no momento. Solicite uma nova remessa ao seu Gestor Distribuidor.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--color-border-subtle)] text-[var(--color-text-secondary)]">
              <tr>
                <th className="py-2 font-medium">Número de Série (S/N)</th>
                <th className="py-2 font-medium">Modelo de Hardware</th>
                <th className="py-2 font-medium">Lote / Remessa</th>
                <th className="py-2 font-medium">Distribuidor Fornecedor</th>
                <th className="py-2 font-medium text-right">Status para Habilitação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border-subtle)]">
              {stockEquipments.map((equipment) => (
                <tr key={equipment.id} className="hover:bg-[var(--color-surface-subtle)]">
                  <td className="py-3 font-mono font-bold text-[var(--color-text-primary)]">{equipment.serialNumber}</td>
                  <td className="py-3 font-semibold text-[var(--color-text-primary)]">{equipment.product.code} — {equipment.product.name}</td>
                  <td className="py-3 font-mono text-[var(--color-text-secondary)]">{equipment.batch?.code ?? 'Sem Lote'}</td>
                  <td className="py-3 text-[var(--color-text-secondary)]">{equipment.distributorOrg?.name ?? '—'}</td>
                  <td className="py-3 text-right">
                    <span className="rounded bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 text-[11px] font-bold text-emerald-400">
                      Disponível p/ Instalar
                    </span>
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
