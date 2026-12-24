import { describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { queryMapEquipmentRows, queryMapFilterOrgs } from './equipment-map-repository';

type MapQuery = Parameters<typeof queryMapEquipmentRows>[1];

describe('equipment-map-repository', () => {
  it.each([
    ['CLIENT', { locationKind: 'CLIENT', distributorId: 'd-1', integratorId: 'i-1', inventoryStatus: 'INSTALADO', activationStatus: 'ATIVO', search: 'SN' }],
    ['INTEGRATOR', { locationKind: 'INTEGRATOR' }],
    ['MANAGER', { locationKind: 'MANAGER' }],
    ['sem filtros', {}],
  ])('executa queryMapEquipmentRows para %s', async (_label, query) => {
    const tx = {
      $queryRaw: vi.fn().mockResolvedValueOnce([
        {
          id: 'e-1', serial_number: 'SN-1', product_code: 'CAM', product_name: 'Cam',
          inventory_status: 'INSTALADO', effective_activation_status: 'ATIVO',
          consumer_account_id: 'c-1', consumer_name: 'Cli', consumer_cep: '01000000',
          assigned_org_id: 'i-1', integrator_name: 'Int', integrator_cep: null,
          distributor_org_id: 'd-1', distributor_name: 'Dist', distributor_cep: null,
          installation_location_id: 'l-1', installation_location_name: 'Loc',
          contract_lat: '-23.5', contract_lng: 'bad', contract_accuracy: 5,
          location_lat: null, location_lng: -46.6, location_accuracy: 10,
        },
      ]),
    } as unknown as TenantTransaction;

    const res = await queryMapEquipmentRows(tx, query as unknown as MapQuery);
    expect(res.truncated).toBe(false);
    expect(res.rows[0]?.contractLat).toBe(-23.5);
    expect(res.rows[0]?.contractLng).toBeNull();
  });

  it('queryMapFilterOrgs separa distribuidores e integradores', async () => {
    const tx = {
      organization: {
        findMany: vi.fn().mockResolvedValueOnce([
          { id: 'd-1', name: 'Dist', isDistributor: true, managerId: null },
          { id: 'i-1', name: 'Int', isDistributor: false, managerId: 'd-1' },
        ]),
      },
    } as unknown as TenantTransaction;
    const orgs = await queryMapFilterOrgs(tx);
    expect(orgs.distributors).toHaveLength(1);
    expect(orgs.integrators).toHaveLength(1);
  });
});
