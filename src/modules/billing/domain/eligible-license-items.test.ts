import { describe, expect, it } from 'vitest';
import { CRM_APP_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';
import { filterEligibleLicenseItems } from './eligible-license-items';

describe('filterEligibleLicenseItems', () => {
  it('does not charge the CRM license without an active approved item', () => {
    const items = [
      { status: 'DESLIGADO' as const, product: { code: 'HW-1', active: true } },
      { status: 'LIGADO' as const, product: { code: 'HW-2', active: false } },
      {
        status: 'LIGADO' as const,
        product: { code: CRM_APP_SERVICE_CODE, active: true },
      },
    ];

    expect(filterEligibleLicenseItems(items)).toEqual([]);
  });

  it('includes the single CRM license alongside eligible active use only', () => {
    const eligibleEquipment = {
      id: 'equipment',
      status: 'LIGADO' as const,
      product: { code: 'HW-1', active: true },
    };
    const crmLicense = {
      id: 'crm',
      status: 'LIGADO' as const,
      product: { code: CRM_APP_SERVICE_CODE, active: true },
    };
    const inactiveEquipment = {
      id: 'inactive',
      status: 'LIGADO' as const,
      product: { code: 'HW-2', active: false },
    };

    expect(
      filterEligibleLicenseItems([eligibleEquipment, crmLicense, inactiveEquipment]),
    ).toEqual([eligibleEquipment, crmLicense]);
  });

  it('excludes shared service from billing when kit has no active hardware', () => {
    const sharedService = {
      id: 'svc-shared',
      status: 'LIGADO' as const,
      parentItemId: null,
      equipmentKitId: 'kit-1',
      product: { code: 'MON01', active: true, isHardware: false },
    };
    const offHardware = {
      id: 'hw-off',
      status: 'DESLIGADO' as const,
      parentItemId: null,
      equipmentKitId: 'kit-1',
      product: { code: 'TOT01', active: true, isHardware: true },
    };

    expect(filterEligibleLicenseItems([sharedService, offHardware])).toEqual([]);
  });

  it('excludes non-billable third-party hardware and does not trigger CRM license alone', () => {
    const nonKhromaHost = {
      id: 'non-khroma-host',
      status: 'LIGADO' as const,
      product: { code: 'EXT-LV023', active: true, isHardware: true, hasComodato: false },
    };
    const crmLicense = {
      id: 'crm',
      status: 'LIGADO' as const,
      product: { code: CRM_APP_SERVICE_CODE, active: true, isHardware: false },
    };

    expect(filterEligibleLicenseItems([nonKhromaHost, crmLicense])).toEqual([]);
  });

  it('bills shared kit service and CRM when kit has only client-stored third-party hardware', () => {
    const thirdPartyHost = {
      id: 'third-host',
      status: 'LIGADO' as const,
      parentItemId: null,
      equipmentKitId: 'kit-3p',
      isThirdPartyHardware: true,
      product: null,
    };
    const sharedService = {
      id: 'svc-shared',
      status: 'LIGADO' as const,
      parentItemId: null,
      equipmentKitId: 'kit-3p',
      product: { code: 'MON01', active: true, isHardware: false },
    };
    const crmLicense = {
      id: 'crm',
      status: 'LIGADO' as const,
      product: { code: CRM_APP_SERVICE_CODE, active: true, isHardware: false },
    };

    expect(filterEligibleLicenseItems([thirdPartyHost, sharedService, crmLicense])).toEqual([
      sharedService,
      crmLicense,
    ]);
  });

  it('excludes Khroma hardware (comodato) from license lines while keeping linked services', () => {
    const khromaHw = {
      id: 'hw-khroma',
      status: 'LIGADO' as const,
      parentItemId: null,
      equipmentKitId: 'kit-1',
      product: { code: 'KME-01', active: true, isHardware: true, hasComodato: true },
    };
    const linkedService = {
      id: 'svc-1',
      status: 'LIGADO' as const,
      parentItemId: 'hw-khroma',
      equipmentKitId: 'kit-1',
      product: { code: 'KMS-01', active: true, isHardware: false },
    };

    expect(filterEligibleLicenseItems([khromaHw, linkedService])).toEqual([linkedService]);
  });
});
