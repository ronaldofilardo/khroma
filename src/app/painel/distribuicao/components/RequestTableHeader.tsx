export function RequestTableHeader() {
  return (
    <thead className="border-b border-[var(--color-border-subtle)] text-[var(--color-text-secondary)]">
      <tr>
        <th className="py-2 font-medium">ID do Pedido</th>
        <th className="py-2 font-medium">Data</th>
        <th className="py-2 font-medium">Integrador Solicitante</th>
        <th className="py-2 font-medium">Produto</th>
        <th className="py-2 font-medium">Qtd</th>
        <th className="py-2 font-medium">Notas do Pedido</th>
        <th className="py-2 font-medium text-right">Ação / Status</th>
      </tr>
    </thead>
  );
}
