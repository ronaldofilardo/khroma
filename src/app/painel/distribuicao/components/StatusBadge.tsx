import type { EquipmentStatus } from '@/modules/equipment/domain/equipment-status';
import { Badge } from '@/design-system/primitives/badge';

type BadgeTone = 'neutral' | 'notice' | 'warning' | 'success' | 'danger';

const STATUS_CONFIG: Record<EquipmentStatus, { label: string; tone: BadgeTone }> = {
  EM_ESTOQUE: { label: 'Estoque Khroma', tone: 'neutral' },
  EM_TRANSITO_GESTOR: { label: 'Em Trânsito para Gestor', tone: 'warning' },
  ESTOQUE_GESTOR: { label: 'Disponível no Gestor', tone: 'notice' },
  EM_TRANSITO_INTEGRADOR: { label: 'Em Trânsito para Integrador', tone: 'warning' },
  CONSIGNADO_INTEGRADOR: { label: 'Consignado c/ Integrador', tone: 'notice' },
  INSTALADO: { label: 'Instalado em Consumidor', tone: 'success' },
  RMA_DEFEITO: { label: 'Defeito / RMA', tone: 'danger' },
  BAIXADO: { label: 'Baixado', tone: 'neutral' },
};

export function StatusBadge({ status }: { readonly status: EquipmentStatus }) {
  const config = STATUS_CONFIG[status] ?? { label: status, tone: 'neutral' as const };

  return <Badge tone={config.tone}>{config.label}</Badge>;
}
