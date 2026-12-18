import { describe, expect, it } from 'vitest';
import type { AccountDto } from '@/app/painel/consumidores/dto';
import { filterAccounts, isAccountPending } from './account-list-filter';

function makeAccount(overrides: Partial<AccountDto> = {}): AccountDto {
  return {
    id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    name: 'Condomínio Alfa',
    kindLabel: 'Condomínio',
    dueDay: 10,
    monthlyTotal: 0,
    contractedTotal: 0,
    enabledWithoutPrice: 0,
    items: [],
    activationChargeId: null,
    activationStep: null,
    canReportPayment: false,
    activationSplit: false,
    activationGroups: [],
    ...overrides,
  };
}

const ALL = { term: '', pendingOnly: false };

describe('filterAccounts', () => {
  it('mantém todas as contas quando não há termo nem filtro', () => {
    const accounts = [makeAccount(), makeAccount({ id: 'b', name: 'Beta' })];
    expect(filterAccounts(accounts, ALL)).toHaveLength(2);
  });

  it('busca por nome ignorando acentos e caixa', () => {
    const accounts = [makeAccount({ name: 'Condomínio São José' }), makeAccount({ id: 'b', name: 'Beta' })];
    expect(filterAccounts(accounts, { term: 'sao jose', pendingOnly: false })).toEqual([
      accounts[0],
    ]);
  });

  it('ordena pendências antes das contas em dia', () => {
    const overdue = makeAccount({ name: 'Zeta', enabledWithoutPrice: 1 });
    const regular = makeAccount({ id: 'b', name: 'Alfa' });
    expect(filterAccounts([regular, overdue], ALL).map((account) => account.name)).toEqual([
      'Zeta',
      'Alfa',
    ]);
  });

  it('ordena alfabeticamente dentro do mesmo estado', () => {
    const beta = makeAccount({ name: 'Beta', enabledWithoutPrice: 1 });
    const alfa = makeAccount({ id: 'b', name: 'Alfa', enabledWithoutPrice: 2 });
    expect(filterAccounts([beta, alfa], ALL).map((account) => account.name)).toEqual([
      'Alfa',
      'Beta',
    ]);
  });

  it('filtra somente pendências quando o filtro está ativo', () => {
    const pending = makeAccount({ name: 'Pendente', activationStep: 'BOLETO_ENVIADO' });
    const fine = makeAccount({ id: 'b', name: 'Em dia' });
    expect(filterAccounts([pending, fine], { term: '', pendingOnly: true })).toEqual([pending]);
  });
});

describe('isAccountPending', () => {
  it('considera pendente a licença ligada aguardando pagamento', () => {
    const account = makeAccount({
      items: [
        {
          id: 'c',
          productId: 'd',
          productCode: 'HW-1',
          productActive: true,
          parentItemId: null,
          parentIsActive: true,
          equipmentKitId: null,
          equipmentKitName: null,
          replacedByItemId: null,
          isSystemManaged: false,
          description: 'Totem',
          serialNumber: null,
          productLabel: 'Totem',
          isHardware: true,
          hasComodato: true,
          status: 'LIGADO',
          activationStatus: 'AGUARDANDO_PAGAMENTO',
          currentPrice: 100,
          enabledAt: null,
          disabledAt: null,
        },
      ],
    });
    expect(isAccountPending(account)).toBe(true);
  });

  it('considera pendente equipamento aguardando S/N ou licença bloqueada', () => {
    const baseAsset = {
      id: 'c', productId: 'd', productCode: 'P-1', productActive: true,
      parentItemId: null, parentIsActive: true, equipmentKitId: null, equipmentKitName: null,
      replacedByItemId: null, isSystemManaged: false, description: 'Ativo', serialNumber: null,
      productLabel: 'Ativo', currentPrice: 100, enabledAt: null, disabledAt: null,
    };
    const waitingSn = makeAccount({ items: [{ ...baseAsset, isHardware: true, hasComodato: true, status: 'DESLIGADO', activationStatus: 'AGUARDANDO_PAGAMENTO' }] });
    const blocked = makeAccount({ items: [{ ...baseAsset, isHardware: false, hasComodato: false, status: 'LIGADO', activationStatus: 'BLOQUEADO' }] });
    expect(isAccountPending(waitingSn)).toBe(true);
    expect(isAccountPending(blocked)).toBe(true);
  });

  it('não considera pendente a conta sem alertas', () => {
    expect(isAccountPending(makeAccount())).toBe(false);
  });
});
