import { describe, expect, it } from 'vitest';

const validUuid1 = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
const validUuid2 = 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22';

describe('Validação de Schemas com Número de Série (S/N)', () => {
  it('aceita serialNumber válido em createContractItemInputSchema', async () => {
    const { createContractItemInputSchema } = await import('@/modules/contracts/contract-item-schemas');
    const valid = createContractItemInputSchema.safeParse({
      consumerAccountId: validUuid1,
      productId: validUuid2,
      description: 'Totem Facial Entrada Social',
      serialNumber: 'SN-KH-2026-9999',
    });

    expect(valid).toMatchObject({
      success: true,
      data: { serialNumber: 'SN-KH-2026-9999' },
    });
  });

  it('aceita múltiplos serviceIds e exige confirmação técnica em requestNonKhromaEquipmentInputSchema', async () => {
    const { requestNonKhromaEquipmentInputSchema } = await import('@/modules/contracts/non-khroma-equipment-schemas');
    const valid = requestNonKhromaEquipmentInputSchema.safeParse({
      consumerAccountId: validUuid1,
      name: 'LuxVision LV023',
      manufacturer: 'LuxVision',
      serialNumber: 'SN-LV023-888',
      serviceIds: [validUuid1, validUuid2],
      technicalRequirementConfirmed: true,
      installationLocation: 'Portaria Social',
    });
    const missingConfirm = requestNonKhromaEquipmentInputSchema.safeParse({
      consumerAccountId: validUuid1,
      name: 'LuxVision LV023',
      manufacturer: 'LuxVision',
      serviceIds: [validUuid2],
      technicalRequirementConfirmed: false,
      installationLocation: 'Portaria Social',
    });

    expect(valid).toMatchObject({
      success: true,
      data: {
        serialNumber: 'SN-LV023-888',
        serviceIds: [validUuid1, validUuid2],
        technicalRequirementConfirmed: true,
      },
    });
    expect(missingConfirm.success).toBe(false);
  });

  it('exige serialNumber válido em requestNonKhromaEquipmentInputSchema', async () => {
    const { requestNonKhromaEquipmentInputSchema } = await import('@/modules/contracts/non-khroma-equipment-schemas');
    const missingSerial = requestNonKhromaEquipmentInputSchema.safeParse({
      consumerAccountId: validUuid1,
      name: 'LuxVision LV023',
      manufacturer: 'LuxVision',
      serialNumber: ' ',
      serviceIds: [validUuid1],
      technicalRequirementConfirmed: true,
      installationLocation: 'Portaria Social',
    });

    expect(missingSerial.success).toBe(false);
  });

  it('aceita múltiplos serviceIds associados ao hardware em createContractItemInputSchema', async () => {
    const { createContractItemInputSchema } = await import('@/modules/contracts/contract-item-schemas');
    const valid = createContractItemInputSchema.safeParse({
      consumerAccountId: validUuid1,
      productId: validUuid2,
      description: 'Totem Facial Entrada Social',
      serialNumber: 'SN-KH-2026-9999',
      serviceIds: [validUuid1, validUuid2],
    });

    expect(valid).toMatchObject({
      success: true,
      data: { serviceIds: [validUuid1, validUuid2] },
    });
  });

  it('valida updateContractItemInputSchema e deleteContractItemInputSchema', async () => {
    const { updateContractItemInputSchema, deleteContractItemInputSchema } = await import(
      '@/modules/contracts/contract-item-schemas'
    );
    const validUpdate = updateContractItemInputSchema.safeParse({
      itemId: validUuid1,
      description: 'Portaria 2 - Totem Atualizado',
      serialNumber: 'SN-EDITED-1234',
    });
    const validDelete = deleteContractItemInputSchema.safeParse({
      itemId: validUuid1,
    });
    const invalidDelete = deleteContractItemInputSchema.safeParse({
      itemId: 'not-a-uuid',
    });

    expect(validUpdate.success).toBe(true);
    expect(validDelete.success).toBe(true);
    expect(invalidDelete.success).toBe(false);
  });
});
