import { describe, expect, it } from 'vitest';
import { filterHealthConsumers, filterHealthIntegrators } from './gestor-health-page-filters';
import type { GestorConsumerAttentionDto, GestorIntegratorHealthDto } from './gestor-health-read-types';

const integrators = [
  { integratorId: 'i-1', closingStatus: 'ATRASADO', connectionState: 'CONECTADO', hasActiveAccessBlock: false },
  { integratorId: 'i-2', closingStatus: 'OK', connectionState: 'ERRO_CONEXAO', hasActiveAccessBlock: true },
  { integratorId: 'i-3', closingStatus: 'OK', connectionState: 'HABILITADO_NAO_CONECTADO', hasActiveAccessBlock: false },
] as unknown as GestorIntegratorHealthDto[];

const consumers = [
  { integratorId: 'i-1', overdueBucket: 'ATRASO_1_30' },
  { integratorId: 'i-1', overdueBucket: 'ATRASO_31_60' },
  { integratorId: 'i-2', overdueBucket: 'ATRASO_60_MAIS' },
] as unknown as GestorConsumerAttentionDto[];

describe('gestor-health-page-filters', () => {
  it('filtra integradores por id, fechamento atrasado e atenção Asaas', () => {
    expect(filterHealthIntegrators(integrators)).toHaveLength(3);
    expect(filterHealthIntegrators(integrators, undefined, 'i-1')).toHaveLength(1);
    expect(filterHealthIntegrators(integrators, 'fechamento_atrasado')).toHaveLength(1);
    expect(filterHealthIntegrators(integrators, 'asaas_atencao')).toHaveLength(2);
    expect(filterHealthIntegrators(integrators, 'bloqueado')).toHaveLength(1);
  });

  it('filtra consumidores por id, atraso 30+ e faixas individuais', () => {
    expect(filterHealthConsumers(consumers)).toHaveLength(3);
    expect(filterHealthConsumers(consumers, undefined, undefined, 'i-1')).toHaveLength(2);
    expect(filterHealthConsumers(consumers, 'atraso_30_mais')).toHaveLength(2);
    expect(filterHealthConsumers(consumers, undefined, '1_30')).toHaveLength(1);
    expect(filterHealthConsumers(consumers, undefined, '31_60')).toHaveLength(1);
    expect(filterHealthConsumers(consumers, undefined, '60_mais')).toHaveLength(1);
  });
});
