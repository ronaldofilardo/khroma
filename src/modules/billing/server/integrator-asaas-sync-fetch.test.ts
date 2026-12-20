import { describe, expect, it, vi } from 'vitest';

const listPaymentsPageMock = vi.hoisted(() => vi.fn());

vi.mock('./integrator-asaas-payment-client', () => ({
  listPaymentsPage: listPaymentsPageMock,
}));

import { fetchRemotePayments } from './integrator-asaas-sync-fetch';

describe('fetchRemotePayments', () => {
  it('retorna partial: true quando o orçamento de tempo já expirou', async () => {
    listPaymentsPageMock.mockClear();
    const result = await fetchRemotePayments('PRODUCTION', 'key', Date.now() - 5000, 1000);
    expect(result.partial).toBe(true);
    expect(result.rows).toEqual([]);
    expect(listPaymentsPageMock).not.toHaveBeenCalled();
  });

  it('retorna partial: false quando percorre todos os status sem estourar o tempo', async () => {
    listPaymentsPageMock.mockResolvedValue({ data: [], hasMore: false });
    const result = await fetchRemotePayments('PRODUCTION', 'key', Date.now(), 60_000);
    expect(result.partial).toBe(false);
    expect(listPaymentsPageMock).toHaveBeenCalledWith('PRODUCTION', 'key', expect.objectContaining({ status: 'OVERDUE' }));
    expect(listPaymentsPageMock).toHaveBeenCalledWith('PRODUCTION', 'key', expect.objectContaining({ status: 'CHARGEBACK_DISPUTE' }));
  });
});
