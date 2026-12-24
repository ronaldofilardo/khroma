import { describe, expect, it } from 'vitest';
import { resolveDisplayMetadata } from './entitlement-metadata-resolver';

type ContractArg = Parameters<typeof resolveDisplayMetadata>[0];
type EquipmentArg = Parameters<typeof resolveDisplayMetadata>[1];

describe('resolveDisplayMetadata', () => {
  it('usa fallbacks quando não há contrato nem equipamento', () => {
    expect(resolveDisplayMetadata(null, null)).toEqual({
      productCode: 'N/A',
      serviceCode: 'N/A',
      hardwareModel: 'Equipamento / Serviço Vinculado',
      comodato: { totalMonths: 24, elapsedMonths: 0, remainingMonths: 24 },
    });
  });

  it('resolve serviço vinculado a item pai com equipamento encontrado', () => {
    const contract = {
      parentItem: { product: { code: 'CAM-1', name: 'Câmera 4K', comodatoMonths: 36 } },
      product: { code: 'LIC-1', name: 'Licença IA', isHardware: false, comodatoMonths: null },
      thirdPartyName: null,
    } as unknown as ContractArg;
    const equipment = {
      product: { code: 'EQ-1', name: 'Câmera Física' },
      comodatoMonthsTotal: 12,
      comodatoMonthsElapsed: 5,
    } as unknown as EquipmentArg;

    expect(resolveDisplayMetadata(contract, equipment)).toEqual({
      productCode: 'CAM-1',
      serviceCode: 'LIC-1',
      hardwareModel: 'Câmera Física',
      comodato: { totalMonths: 12, elapsedMonths: 5, remainingMonths: 7 },
    });
  });

  it('resolve hardware próprio e hardware de terceiro sem equipment', () => {
    const hw = {
      parentItem: null,
      product: { code: 'HW-1', name: 'Totem', isHardware: true, comodatoMonths: 18 },
      thirdPartyName: 'Camera Externa',
    } as unknown as ContractArg;
    expect(resolveDisplayMetadata(hw, null)).toEqual({
      productCode: 'HW-1',
      serviceCode: 'N/A',
      hardwareModel: 'Camera Externa',
      comodato: { totalMonths: 18, elapsedMonths: 0, remainingMonths: 18 },
    });
  });

  it('resolve serviço avulso e fallback para equipamento sem contrato', () => {
    const svc = {
      parentItem: null,
      product: { code: 'SVC-1', name: 'Monitoramento', isHardware: false, comodatoMonths: null },
      thirdPartyName: null,
    } as unknown as ContractArg;
    expect(resolveDisplayMetadata(svc, null).serviceCode).toBe('SVC-1');

    const eq = {
      product: { code: 'EQ-2', name: 'DVR' },
      comodatoMonthsTotal: 12,
      comodatoMonthsElapsed: 15,
    } as unknown as EquipmentArg;
    expect(resolveDisplayMetadata(null, eq)).toMatchObject({
      productCode: 'EQ-2',
      comodato: { totalMonths: 12, elapsedMonths: 15, remainingMonths: 0 },
    });
  });
});
