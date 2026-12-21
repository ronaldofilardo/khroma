import { Badge } from '@/design-system/primitives/badge';
import {
  formatAsaasConnectionLabel,
  type GestorAsaasConnectionState,
} from '@/modules/billing/domain/gestor-asaas-status-rules';
import type { ClosingHealthStatus, HealthSemaphore } from '@/modules/billing/domain/gestor-health-rules';

const SEMAPHORE_META: Readonly<Record<HealthSemaphore, { readonly label: string; readonly tone: 'success' | 'warning' | 'danger' }>> = {
  VERDE: { label: 'Saudável', tone: 'success' },
  AMARELO: { label: 'Atenção', tone: 'warning' },
  VERMELHO: { label: 'Crítico', tone: 'danger' },
};

const ASAAS_TONE: Readonly<Record<GestorAsaasConnectionState, 'neutral' | 'success' | 'warning' | 'danger'>> = {
  NAO_USA: 'neutral',
  HABILITADO_NAO_CONECTADO: 'warning',
  CONECTADO: 'success',
  ERRO_CONEXAO: 'danger',
};

const CLOSING_META: Readonly<Record<ClosingHealthStatus, { readonly label: string; readonly tone: 'success' | 'warning' | 'danger' }>> = {
  EM_DIA: { label: 'Em dia', tone: 'success' },
  PENDENTE: { label: 'Pendente', tone: 'warning' },
  ATRASADO: { label: 'Atrasado', tone: 'danger' },
};

export function SemaphoreBadge({ semaphore }: { readonly semaphore: HealthSemaphore }) {
  const meta = SEMAPHORE_META[semaphore];
  return (
    <Badge tone={meta.tone} size="xs">
      {meta.label}
    </Badge>
  );
}

export function AsaasConnectionBadge({ state }: { readonly state: GestorAsaasConnectionState }) {
  return (
    <Badge tone={ASAAS_TONE[state]} size="xs">
      {formatAsaasConnectionLabel(state)}
    </Badge>
  );
}

export function ClosingHealthBadge({ status }: { readonly status: ClosingHealthStatus }) {
  const meta = CLOSING_META[status];
  return (
    <Badge tone={meta.tone} size="xs">
      {meta.label}
    </Badge>
  );
}

export function formatUpdatedAtPtBr(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    dateStyle: 'short',
    timeStyle: 'short',
  });
}
