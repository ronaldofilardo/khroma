import type {
  MapLocationScope,
  MapPinLocationKind,
  MapPinSeverity,
  MapPrecisionFilter,
} from '@/modules/equipment/domain/equipment-map-types';

/** Ponto único de configuração de tiles (facilita troca futura por API paga). */
export const MAP_TILE_CONFIG = {
  url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution: '&copy; OpenStreetMap contributors',
  maxZoom: 19,
} as const;

export const MAP_LOCATION_SCOPE_OPTIONS: readonly { readonly value: MapLocationScope; readonly label: string }[] = [
  { value: 'ALL', label: 'Todos os locais' },
  { value: 'CLIENT', label: 'Clientes' },
  { value: 'INTEGRATOR', label: 'Integradores' },
  { value: 'MANAGER', label: 'Gestores' },
];

export const MAP_PRECISION_OPTIONS: readonly { readonly value: MapPrecisionFilter; readonly label: string }[] = [
  { value: 'GPS', label: 'Somente GPS' },
  { value: 'CEP_ONLY', label: 'Somente CEP aproximado' },
];

export const MAP_LOCATION_KIND_LABELS: Record<MapPinLocationKind, string> = {
  CLIENT: 'Cliente final',
  INTEGRATOR: 'Integrador',
  MANAGER: 'Gestor',
};

export const MAP_SEVERITY_LABELS: Record<MapPinSeverity, string> = {
  danger: 'Alerta / Bloqueado / RMA',
  pending: 'Aguardando licença / localização',
  active: 'Ativo / Instalado',
  transit: 'Em trânsito / Estoque parceiro',
  neutral: 'Neutro / Outros',
};

export const MAP_SEVERITY_ORDER: readonly MapPinSeverity[] = ['danger', 'pending', 'active', 'transit', 'neutral'];
