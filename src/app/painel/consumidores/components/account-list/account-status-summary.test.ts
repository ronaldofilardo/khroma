import { describe, expect, it } from 'vitest';
import type { AccountDto, AssetDto } from '@/app/painel/consumidores/dto';
import { summarizeAccountOperationalStatus } from './account-status-summary';

function makeAsset(overrides: Partial<AssetDto> = {}): AssetDto {
  return {
    id: 'asset-1',
    productId: 'prod-1',
    productCode: 'KMS-0107',
    productActive: true,
    parentItemId: null,
    parentIsActive: true,
    equipmentKitId: null,
    equipmentKitName: null,
    replacedByItemId: null,
    isSystemManaged: false,
    description: 'Biometria Facial',
    serialNumber: null,
    productLabel: 'Biometria Facial',
    isHardware: false,
    hasComodato: false,
    status: 'LIGADO',
    activationStatus: 'ATIVO',
    currentPrice: 139,
    enabledAt: null,
    disabledAt: null,
    ...overrides,
  };
}

function makeAccount(overrides: Partial<AccountDto> = {}): AccountDto {
  return {
    id: 'acc-1',
    name: 'Amore mio',
    kindLabel: 'Residência',
    dueDay: 12,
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

describe('summarizeAccountOperationalStatus', () => {
  it('retorna conta vazia sem pendências quando não há itens', () => {
    const summary = summarizeAccountOperationalStatus(makeAccount());
    expect(summary).toEqual({
      equipmentCount: 0,
      serviceCount: 0,
      hasPending: false,
      badges: [{ id: 'empty', label: 'Sem equipamentos ou serviços', tone: 'muted' }],
    });
  });

  it('diferencia hardware aguardando remessa (openRequest) e aguardando S/N (undefined)', () => {
    const openReq = { id: 'req-1', requestCode: 'PED-1', status: 'PENDENTE' as const, createdAt: '2026-12-01' };
    const hw1 = makeAsset({ id: 'hw-1', isHardware: true, hasComodato: true, openRequest: openReq });
    const hw2 = makeAsset({ id: 'hw-2', isHardware: true, hasComodato: true });
    const childWaiting = makeAsset({ id: 'svc-1', parentItemId: 'hw-2', parentIsActive: false, status: 'DESLIGADO', activationStatus: 'AGUARDANDO_PAGAMENTO' });
    const summary = summarizeAccountOperationalStatus(makeAccount({ items: [hw1, hw2, childWaiting] }));
    expect(summary.equipmentCount).toBe(2);
    expect(summary.serviceCount).toBe(1);
    expect(summary.hasPending).toBe(true);
    expect(summary.badges.map((badge) => badge.label)).toEqual([
      '1 equip. aguardando remessa',
      '1 equip. aguardando S/N',
    ]);
  });

  it('exibe pronto p/ 1º boleto, ignora CRM desligado e respeita fallback de activationStep', () => {
    const crm = makeAsset({ id: 'crm', productCode: 'KMC-0101', isSystemManaged: true, status: 'DESLIGADO', activationStatus: 'AGUARDANDO_PAGAMENTO' });
    const readySvc = makeAsset({ id: 'svc-1', status: 'DESLIGADO', activationStatus: 'AGUARDANDO_PAGAMENTO' });
    const readySummary = summarizeAccountOperationalStatus(makeAccount({ items: [crm, readySvc] }));
    expect(readySummary.badges.map((badge) => badge.label)).toEqual(['1 pronto p/ 1º boleto']);
    expect(readySummary.hasPending).toBe(false);

    const stepSummary = summarizeAccountOperationalStatus(makeAccount({ items: [readySvc], activationStep: 'BOLETO_ENVIADO' }));
    expect(stepSummary.hasPending).toBe(true);
    expect(stepSummary.badges.map((badge) => badge.label)).toEqual(['Boleto enviado · informar pagamento']);
  });

  it('exibe grupos split em etapas distintas e prioriza bloqueios/ativos/desligados', () => {
    const blocked = makeAsset({ id: 's1', activationStatus: 'BLOQUEADO' });
    const active = makeAsset({ id: 's2', activationStatus: 'ATIVO' });
    const disabled = makeAsset({ id: 's3', status: 'DESLIGADO', activationStatus: 'ATIVO' });
    const replaced = makeAsset({ id: 's4', replacedByItemId: 's2', activationStatus: 'BLOQUEADO' });
    const summary = summarizeAccountOperationalStatus(makeAccount({
      items: [blocked, active, disabled, replaced],
      activationGroups: [
        { kind: 'EQUIPAMENTO', label: 'Licença + Comodato', chargeId: 'c1', step: 'BOLETO_ENVIADO', canReportPayment: true },
        { kind: 'SERVICO', label: 'Serviços', chargeId: 'c2', step: 'SOLICITACAO', canReportPayment: false },
      ],
    }));
    expect(summary.serviceCount).toBe(3);
    expect(summary.badges.map((badge) => [badge.label, badge.tone])).toEqual([
      ['1 licença bloqueada', 'danger'],
      ['Licença + Comodato: Boleto enviado · informar pagamento', 'pending'],
      ['Serviços: Aguardando envio do boleto', 'pending'],
      ['1 licença ativa', 'active'],
      ['1 serviço desligado', 'muted'],
    ]);
  });

  it('mostra equipamento pronto p/ ativar quando tem S/N e nenhuma licença vinculada', () => {
    const hwReady = makeAsset({ id: 'hw-1', isHardware: true, hasComodato: true, serialNumber: 'SN-1', status: 'DESLIGADO', activationStatus: 'AGUARDANDO_PAGAMENTO', linkedServiceState: 'NONE' });
    const summary = summarizeAccountOperationalStatus(makeAccount({ items: [hwReady] }));
    expect(summary.hasPending).toBe(false);
    expect(summary.badges).toEqual([{ id: 'ready-hw', label: '1 equip. pronto p/ ativar', tone: 'accent' }]);
  });
});
