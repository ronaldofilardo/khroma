import { describe, expect, it } from 'vitest';
import { resolvePreferredConsumerAccountId } from './serial-consumer-prefill-rules';

const accounts = [
  { id: 'acc-1', name: 'Cliente Um' },
  { id: 'acc-2', name: 'Cliente Dois' },
];
const requests = [{ requestCode: 'PED-10', consumerAccountId: 'acc-2' }];

describe('resolvePreferredConsumerAccountId', () => {
  it('retorna o cliente do pedido correspondente ao movimento mais recente', () => {
    const movements = [{ requestCode: 'PED-10' }, { requestCode: 'PED-01' }];
    expect(resolvePreferredConsumerAccountId(movements, requests, accounts)).toBe('acc-2');
  });

  it('usa a primeira conta disponivel quando nao ha correspondencia', () => {
    expect(resolvePreferredConsumerAccountId([{ requestCode: 'PED-99' }], requests, accounts)).toBe('acc-1');
  });
});
