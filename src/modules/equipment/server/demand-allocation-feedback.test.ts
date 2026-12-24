import { describe, expect, it } from 'vitest';
import type { Session } from '@/server/session';
import { buildScanAllocationFeedback } from './demand-allocation-feedback';

const baseReq = {
  requestCode: 'SOL-10',
  requesterOrg: { name: 'Int Alpha', isDistributor: false, manager: { name: 'Gestor SP' } },
  consumerAccount: { name: 'Cliente X' },
  originRequest: null,
};

const supportSession: Session = {
  sessionId: 'sess-1',
  expiresAt: new Date('2099-01-01T00:00:00.000Z'),
  userId: 'u-1', organizationId: 'org-1', email: 's@khroma.local', role: 'SUPORTE', scope: 'SUPORTE',
};

describe('buildScanAllocationFeedback', () => {
  it('omite PII para ESTOQUISTA', () => {
    const res = buildScanAllocationFeedback({ ...supportSession, role: 'ESTOQUISTA' }, 'alloc-1', baseReq);
    expect(res.destinationLabel).toBe('Reservado — Pedido SOL-10 (separar para expedição)');
  });

  it('resolve destino a partir de originRequest quando presente', () => {
    const res = buildScanAllocationFeedback(supportSession, 'alloc-1', {
      ...baseReq,
      originRequest: {
        requesterOrg: { name: 'Int Orig', manager: null },
        consumerAccount: null,
      },
    });
    expect(res.destinationLabel).toBe('Vai para Suporte / Int Orig / Cliente X (SOL-10)');
  });

  it('resolve destino para distribuidor e integrador direto', () => {
    const dist = buildScanAllocationFeedback(supportSession, 'alloc-1', {
      ...baseReq,
      requesterOrg: { name: 'Dist Sul', isDistributor: true, manager: null },
      consumerAccount: null,
    });
    expect(dist.destinationLabel).toBe('Vai para Dist Sul / Estoque do Gestor / Estoque (SOL-10)');

    const direct = buildScanAllocationFeedback(supportSession, 'alloc-1', baseReq);
    expect(direct.destinationLabel).toBe('Vai para Gestor SP / Int Alpha / Cliente X (SOL-10)');
  });
});
