import type {
  GestorConsumerAttentionDto,
  GestorIntegratorHealthDto,
} from './gestor-health-read-types';

export function filterHealthIntegrators(
  rows: readonly GestorIntegratorHealthDto[],
  filtro?: string,
  integradorId?: string,
): readonly GestorIntegratorHealthDto[] {
  const scoped = integradorId ? rows.filter((row) => row.integratorId === integradorId) : rows;
  if (filtro === 'bloqueado') return scoped.filter((row) => row.hasActiveAccessBlock);
  if (filtro === 'fechamento_atrasado') return scoped.filter((row) => row.closingStatus === 'ATRASADO');
  if (filtro === 'asaas_atencao') {
    return scoped.filter(
      (row) => row.connectionState === 'HABILITADO_NAO_CONECTADO' || row.connectionState === 'ERRO_CONEXAO',
    );
  }
  return scoped;
}

export function filterHealthConsumers(
  rows: readonly GestorConsumerAttentionDto[],
  filtro?: string,
  faixa?: string,
  integradorId?: string,
): readonly GestorConsumerAttentionDto[] {
  const scoped = integradorId ? rows.filter((row) => row.integratorId === integradorId) : rows;
  const byFilter = filtro === 'atraso_30_mais' ? scoped.filter((row) => row.overdueBucket !== 'ATRASO_1_30') : scoped;
  if (faixa === '1_30') return byFilter.filter((row) => row.overdueBucket === 'ATRASO_1_30');
  if (faixa === '31_60') return byFilter.filter((row) => row.overdueBucket === 'ATRASO_31_60');
  if (faixa === '60_mais') return byFilter.filter((row) => row.overdueBucket === 'ATRASO_60_MAIS');
  return byFilter;
}
