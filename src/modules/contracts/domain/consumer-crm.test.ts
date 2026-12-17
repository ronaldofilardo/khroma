import { describe, expect, it } from 'vitest';
import { CRM_APP_SERVICE_CODE, isCrmManagedServiceCode } from './consumer-crm';

describe('consumer CRM product identity', () => {
  it('reserves KMC-0101 for the account-level CRM license, not KMS-0101', () => {
    expect(CRM_APP_SERVICE_CODE).toBe('KMC-0101');
    expect(isCrmManagedServiceCode('KMC-0101')).toBe(true);
    expect(isCrmManagedServiceCode('KMS-0101')).toBe(false);
  });
});
