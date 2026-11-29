import type { EquipmentStatus } from '@/modules/equipment/domain/equipment-status';

const STATUS_CONFIG: Record<EquipmentStatus, { label: string; bg: string; text: string }> = {
  EM_ESTOQUE: { label: 'Estoque Khroma', bg: 'bg-zinc-100', text: 'text-zinc-800' },
  EM_TRANSITO_GESTOR: { label: 'Em Trânsito para Gestor', bg: 'bg-amber-100', text: 'text-amber-800' },
  ESTOQUE_GESTOR: { label: 'Disponível no Gestor', bg: 'bg-blue-100', text: 'text-blue-800' },
  EM_TRANSITO_INTEGRADOR: { label: 'Em Trânsito para Integrador', bg: 'bg-orange-100', text: 'text-orange-800' },
  CONSIGNADO_INTEGRADOR: { label: 'Consignado c/ Integrador', bg: 'bg-purple-100', text: 'text-purple-800' },
  INSTALADO: { label: 'Instalado em Consumidor', bg: 'bg-emerald-100', text: 'text-emerald-800' },
  RMA_DEFEITO: { label: 'Defeito / RMA', bg: 'bg-red-100', text: 'text-red-800' },
  BAIXADO: { label: 'Baixado', bg: 'bg-zinc-200', text: 'text-zinc-600' },
};

export function StatusBadge({ status }: { readonly status: EquipmentStatus }) {
  const config = STATUS_CONFIG[status] ?? { label: status, bg: 'bg-zinc-100', text: 'text-zinc-800' };

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${config.bg} ${config.text}`}>
      {config.label}
    </span>
  );
}
