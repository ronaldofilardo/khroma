import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ asaasRequest: vi.fn() }));
vi.mock('./integrator-asaas-http', () => ({ asaasRequest: mocks.asaasRequest }));

import {
  createCustomer,
  createPayment,
  deletePayment,
  findPaymentsByReference,
  getPayment,
  listPaymentsPage,
} from './integrator-asaas-payment-client';

describe('integrator-asaas-payment-client', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('cria cliente com e sem campos opcionais', async () => {
    mocks.asaasRequest.mockResolvedValue({ id: 'cus_1' });
    await createCustomer('SANDBOX', 'k', { name: 'A', cpfCnpj: '123' });
    await createCustomer('SANDBOX', 'k', {
      name: 'B', cpfCnpj: '456', email: 'b@c.com', phone: '1199', externalReference: 'ref',
    });
    expect(mocks.asaasRequest).toHaveBeenCalledTimes(2);
  });

  it('cria, consulta e exclui pagamento', async () => {
    mocks.asaasRequest.mockResolvedValue({ id: 'pay_1', status: 'PENDING', value: 10 });
    await createPayment('SANDBOX', 'k', {
      customer: 'cus_1', billingType: 'PIX', value: 10, dueDate: '2027-01-01', description: 'd', externalReference: 'r',
    });
    await getPayment('SANDBOX', 'k', 'pay/1');
    await deletePayment('SANDBOX', 'k', 'pay/1');
    expect(mocks.asaasRequest).toHaveBeenCalledTimes(3);
  });

  it('lista por referência e pagina com/sem status', async () => {
    mocks.asaasRequest.mockResolvedValueOnce({ data: [{ id: 'pay_1' }] });
    expect(await findPaymentsByReference('SANDBOX', 'k', 'ref 1')).toHaveLength(1);

    mocks.asaasRequest.mockResolvedValueOnce({});
    expect(await findPaymentsByReference('SANDBOX', 'k', 'ref 2')).toEqual([]);

    mocks.asaasRequest.mockResolvedValue({ data: [] });
    await listPaymentsPage('SANDBOX', 'k', { offset: 0 });
    await listPaymentsPage('SANDBOX', 'k', { offset: 10, limit: 50, status: 'RECEIVED' });
    expect(mocks.asaasRequest).toHaveBeenCalledTimes(4);
  });
});
