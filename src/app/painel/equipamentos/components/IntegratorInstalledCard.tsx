import type { EquipmentItemDto } from '../types';

export function IntegratorInstalledCard({ equipmentList }: { readonly equipmentList: readonly EquipmentItemDto[] }) {
  const installedEquipments = equipmentList.filter(
    (equipment) => equipment.status === 'INSTALADO' || Boolean(equipment.currentConsumerAccount),
  );

  return (
    <section className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6 shadow-sm">
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-[var(--color-text-primary)]">
            3. Equipamentos Instalados & Ativos em Clientes
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Equipamentos vinculados a condomínios e contas de clientes da sua carteira.
          </p>
        </div>
        <span className="rounded bg-blue-500/10 border border-blue-500/30 px-3 py-1 text-xs font-bold text-blue-400 self-start sm:self-auto">
          {installedEquipments.length} Equipamento(s) em Operação
        </span>
      </div>

      {installedEquipments.length === 0 ? (
        <div className="rounded border border-dashed border-[var(--color-border-subtle)] p-6 text-center text-xs text-[var(--color-text-muted)]">
          Nenhum equipamento instalado em clientes no momento. Vincule os equipamentos disponíveis diretamente na ficha de cada cliente.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--color-border-subtle)] text-[var(--color-text-secondary)]">
              <tr>
                <th className="py-2 font-medium">S/N</th>
                <th className="py-2 font-medium">Modelo</th>
                <th className="py-2 font-medium">Cliente Vinculado</th>
                <th className="py-2 font-medium">Lote Original</th>
                <th className="py-2 font-medium text-right">Ciclo de Comodato</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border-subtle)]">
              {installedEquipments.map((equipment) => (
                <tr key={equipment.id} className="hover:bg-[var(--color-surface-subtle)]">
                  <td className="py-3 font-mono font-bold text-[var(--color-text-primary)]">{equipment.serialNumber}</td>
                  <td className="py-3 font-semibold text-[var(--color-text-primary)]">{equipment.product.code} — {equipment.product.name}</td>
                  <td className="py-3 text-[var(--color-text-primary)] font-medium">
                    {equipment.currentConsumerAccount?.name ?? 'Conta Cliente'}
                  </td>
                  <td className="py-3 font-mono text-[var(--color-text-secondary)]">{equipment.batch?.code ?? '—'}</td>
                  <td className="py-3 text-right text-[var(--color-text-secondary)]">
                    Mês {equipment.comodatoMonthsElapsed} de {equipment.comodatoMonthsTotal}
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
