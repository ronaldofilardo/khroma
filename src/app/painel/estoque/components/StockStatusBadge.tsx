import type { EquipmentStatus } from '@/modules/equipment/domain/equipment-status';
import { Badge } from '@/design-system/primitives/badge';

type BadgeTone = 'neutral' | 'notice' | 'warning' | 'success' | 'danger';

const STATUS_LABELS: Record<EquipmentStatus, { label: string; tone: BadgeTone }> = {
  EM_ESTOQUE: { label: 'Estoque Central Khroma', tone: 'success' },
  EM_TRANSITO_GESTOR: { label: 'Em Trânsito p/ Distribuidor', tone: 'warning' },
  ESTOQUE_GESTOR: { label: 'Estoque no Distribuidor', tone: 'notice' },
  EM_TRANSITO_INTEGRADOR: { label: 'Em Trânsito p/ Integrador', tone: 'warning' },
  CONSIGNADO_INTEGRADOR: { label: 'Consignado c/ Integrador', tone: 'notice' },
  INSTALADO: { label: 'Instalado em Consumidor', tone: 'notice' },
  RMA_DEFEITO: { label: 'Defeito / RMA', tone: 'danger' },
  BAIXADO: { label: 'Baixado', tone: 'neutral' },
};

export function StockStatusBadge({ status }: { readonly status: EquipmentStatus }) {
  const badgeConfig = STATUS_LABELS[status] ?? { label: status, tone: 'neutral' as const };

  return <Badge tone={badgeConfig.tone}>{badgeConfig.label}</Badge>;
}
