import { describe, expect, it } from 'vitest';
import {
  matchesIntegratorStatusFilter,
  resolveIntegratorOperationalStatus,
} from './integrator-status-rules';

describe('resolveIntegratorOperationalStatus', () => {
  it('seleciona o titular INTEGRADOR e identifica status diversos', () => {
    const suspended = resolveIntegratorOperationalStatus({
      users: [
        { fullName: 'Func', email: 'f@x.com', role: 'FUNCIONARIO', status: 'ACTIVE' },
        { fullName: 'Titular', email: 't@x.com', role: 'INTEGRADOR', status: 'SUSPENDED' },
      ],
      isBlocked: true,
      settlementDay: 15,
    });
    expect(suspended).toMatchObject({
      status: 'SUSPENDED',
      isBlocked: true,
      hasSettlementDay: true,
      titularName: 'Titular',
    });
  });

  it('distingue custódia ativa de custódia afastada e filtra corretamente', () => {
    const custodyActive = resolveIntegratorOperationalStatus({
      users: [{ fullName: 'A', email: 'a@x.com', role: 'INTEGRADOR', status: 'ACTIVE' }],
      inCustody: true,
      settlementDay: null,
    });
    const custodyDeparted = resolveIntegratorOperationalStatus({
      users: [{ fullName: 'B', email: 'b@x.com', role: 'INTEGRADOR', status: 'DEPARTED' }],
      inCustody: true,
      settlementDay: 10,
    });

    expect(custodyActive.status).toBe('CUSTODY_ACTIVE');
    expect(custodyDeparted.status).toBe('CUSTODY_DEPARTED');
    expect(matchesIntegratorStatusFilter(custodyActive, 'IN_CUSTODY')).toBe(true);
    expect(matchesIntegratorStatusFilter(custodyActive, 'NO_SETTLEMENT_DAY')).toBe(true);
    expect(matchesIntegratorStatusFilter(custodyDeparted, 'ACTIVE')).toBe(false);
  });
});
