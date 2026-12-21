import { diffSaoPauloCalendarDays } from './gestor-overdue-rules';

export type GestorAsaasConnectionState =
  | 'NAO_USA'
  | 'HABILITADO_NAO_CONECTADO'
  | 'CONECTADO'
  | 'ERRO_CONEXAO';

export type IntegratorAsaasRawStatus =
  | 'CONNECTED'
  | 'INVALID_KEY'
  | 'ACCOUNT_PENDING'
  | 'WEBHOOK_ERROR'
  | 'DISCONNECTED';

const CONNECTION_LABELS: Readonly<Record<GestorAsaasConnectionState, string>> = {
  NAO_USA: 'Não usa Asaas',
  HABILITADO_NAO_CONECTADO: 'Pendente conexão',
  CONECTADO: 'Conectado',
  ERRO_CONEXAO: 'Erro na conexão',
};

export const STALE_SYNC_DAYS_THRESHOLD = 7;

export function isIntegratorAsaasEnabled(
  paymentFlow: string | null | undefined,
  usesAsaas: boolean | null | undefined,
): boolean {
  return paymentFlow === 'DIRETO' && usesAsaas === true;
}

export function classifyGestorAsaasState(input: {
  readonly paymentFlow: string | null | undefined;
  readonly usesAsaas: boolean | null | undefined;
  readonly accountStatus: IntegratorAsaasRawStatus | null | undefined;
}): GestorAsaasConnectionState {
  if (!isIntegratorAsaasEnabled(input.paymentFlow, input.usesAsaas)) return 'NAO_USA';
  if (!input.accountStatus || input.accountStatus === 'DISCONNECTED') {
    return 'HABILITADO_NAO_CONECTADO';
  }
  if (input.accountStatus === 'CONNECTED') return 'CONECTADO';
  return 'ERRO_CONEXAO';
}

export function isAsaasSyncStale(
  connectionState: GestorAsaasConnectionState,
  lastSyncAt: Date | null,
  now: Date,
): boolean {
  if (connectionState !== 'CONECTADO') return false;
  if (lastSyncAt === null) return true;
  return diffSaoPauloCalendarDays(now, lastSyncAt) > STALE_SYNC_DAYS_THRESHOLD;
}

export function formatAsaasConnectionLabel(state: GestorAsaasConnectionState): string {
  return CONNECTION_LABELS[state];
}
