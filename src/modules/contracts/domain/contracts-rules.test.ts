import { describe, expect, it } from 'vitest';
import {
  getAccountKindLabel,
  getContractedMonthlyTotal,
  getDueDayValidationError,
  getEnabledItemsWithoutPrice,
  getEnableValidationError,
  getMonthlyBillingTotal,
} from './contracts-rules';

describe('getDueDayValidationError (D-25: livre escolha, 1..31)', () => {
  it('aceita qualquer dia inteiro de 1 a 31', () => {
    expect(getDueDayValidationError(1)).toBeNull();
    expect(getDueDayValidationError(15)).toBeNull();
    expect(getDueDayValidationError(31)).toBeNull();
  });

  it('recusa valores fora de 1..31 ou fracionários', () => {
    expect(getDueDayValidationError(0)).toContain('entre 1 e 31');
    expect(getDueDayValidationError(32)).toContain('entre 1 e 31');
    expect(getDueDayValidationError(-1)).toContain('entre 1 e 31');
    expect(getDueDayValidationError(1.5)).toContain('inteiro');
  });
});

describe('getEnableValidationError (liga/desliga + preço vigente)', () => {
  it('liga quando há preço vigente e o item está desligado', () => {
    expect(
      getEnableValidationError({
        currentStatus: 'DESLIGADO',
        desiredStatus: 'LIGADO',
        hasCurrentPrice: true,
      }),
    ).toBeNull();
  });

  it('desliga quando o item está ligado (sem exigência de preço)', () => {
    expect(
      getEnableValidationError({
        currentStatus: 'LIGADO',
        desiredStatus: 'DESLIGADO',
        hasCurrentPrice: false,
      }),
    ).toBeNull();
  });

  it('recusa ligar sem preço vigente (Sprint D: licença sem preço é recusada)', () => {
    const error = getEnableValidationError({
      currentStatus: 'DESLIGADO',
      desiredStatus: 'LIGADO',
      hasCurrentPrice: false,
    });
    expect(error).toContain('preço vigente');
  });

  it('conflito quando o item já está no estado desejado', () => {
    expect(
      getEnableValidationError({
        currentStatus: 'LIGADO',
        desiredStatus: 'LIGADO',
        hasCurrentPrice: true,
      }),
    ).toContain('já está licenciado');
    expect(
      getEnableValidationError({
        currentStatus: 'DESLIGADO',
        desiredStatus: 'DESLIGADO',
        hasCurrentPrice: true,
      }),
    ).toContain('já está desligado');
  });
});

describe('getMonthlyBillingTotal / getEnabledItemsWithoutPrice', () => {
  it('soma somente itens LIGADOS com preço vigente', () => {
    const total = getMonthlyBillingTotal([
      { status: 'LIGADO', currentPrice: 99.9 },
      { status: 'LIGADO', currentPrice: 45.5 },
      { status: 'DESLIGADO', currentPrice: 200 },
      { status: 'LIGADO', currentPrice: null },
    ]);
    expect(total).toBe(145.4);
  });

  it('calcula o valor a ser pago mensalmente total (todos os itens contratados com preço)', () => {
    const total = getContractedMonthlyTotal([
      { status: 'LIGADO', currentPrice: 99.9 },
      { status: 'LIGADO', currentPrice: 45.5 },
      { status: 'DESLIGADO', currentPrice: 200 },
      { status: 'LIGADO', currentPrice: null },
    ]);
    expect(total).toBe(345.4);
  });

  it('total zero quando nada está ligado', () => {
    expect(
      getMonthlyBillingTotal([
        { status: 'DESLIGADO', currentPrice: 99.9 },
        { status: 'DESLIGADO', currentPrice: null },
      ]),
    ).toBe(0);
  });

  it('conta itens ligados sem preço vigente para sinalização', () => {
    expect(
      getEnabledItemsWithoutPrice([
        { status: 'LIGADO', currentPrice: null },
        { status: 'LIGADO', currentPrice: 10 },
        { status: 'DESLIGADO', currentPrice: null },
      ]),
    ).toBe(1);
  });
});

describe('getAccountKindLabel', () => {
  it('traduz os tipos de conta para pt-BR', () => {
    expect(getAccountKindLabel('CONDOMINIO')).toBe('Condomínio');
    expect(getAccountKindLabel('INDUSTRIA')).toBe('Indústria');
    expect(getAccountKindLabel('RESIDENCIA')).toBe('Residência');
    expect(getAccountKindLabel('DESCONHECIDO')).toBe('DESCONHECIDO');
  });
});

describe('Validação de Schemas com Número de Série (S/N)', () => {
  const validUuid1 = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
  const validUuid2 = 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22';

  it('aceita serialNumber válido em createContractItemInputSchema', async () => {
    const { createContractItemInputSchema } = await import('@/modules/contracts/types');
    const valid = createContractItemInputSchema.safeParse({
      consumerAccountId: validUuid1,
      productId: validUuid2,
      description: 'Totem Facial Entrada Social',
      serialNumber: 'SN-KH-2026-9999',
      status: 'LIGADO',
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.serialNumber).toBe('SN-KH-2026-9999');
    }
  });

  it('aceita serialNumber opcional em requestNonKhromaEquipmentInputSchema', async () => {
    const { requestNonKhromaEquipmentInputSchema } = await import('@/modules/contracts/types');
    const valid = requestNonKhromaEquipmentInputSchema.safeParse({
      consumerAccountId: validUuid1,
      name: 'Leitor Facial Intelbras',
      manufacturer: 'Intelbras',
      serialNumber: 'SN-INTELBRAS-888',
      serviceId: validUuid2,
      installationLocation: 'Portaria Social',
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.serialNumber).toBe('SN-INTELBRAS-888');
      expect(valid.data.serviceId).toBe(validUuid2);
    }
  });

  it('aceita múltiplos serviceIds associados ao hardware em createContractItemInputSchema', async () => {
    const { createContractItemInputSchema } = await import('@/modules/contracts/types');
    const valid = createContractItemInputSchema.safeParse({
      consumerAccountId: validUuid1,
      productId: validUuid2,
      description: 'Totem Facial Entrada Social',
      serialNumber: 'SN-KH-2026-9999',
      serviceIds: [validUuid1, validUuid2],
      status: 'LIGADO',
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.serviceIds).toHaveLength(2);
    }
  });

  it('valida updateContractItemInputSchema e deleteContractItemInputSchema', async () => {
    const { updateContractItemInputSchema, deleteContractItemInputSchema } = await import(
      '@/modules/contracts/types'
    );
    const validUpdate = updateContractItemInputSchema.safeParse({
      itemId: validUuid1,
      description: 'Portaria 2 - Totem Atualizado',
      serialNumber: 'SN-EDITED-1234',
    });
    expect(validUpdate.success).toBe(true);

    const validDelete = deleteContractItemInputSchema.safeParse({
      itemId: validUuid1,
    });
    expect(validDelete.success).toBe(true);

    const invalidDelete = deleteContractItemInputSchema.safeParse({
      itemId: 'not-a-uuid',
    });
    expect(invalidDelete.success).toBe(false);
  });
});
