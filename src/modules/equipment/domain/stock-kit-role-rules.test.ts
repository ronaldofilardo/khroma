import { describe, expect, it } from 'vitest';
import { deriveStockKitRole, STOCK_KIT_ROLE_LABELS } from './stock-kit-role-rules';

describe('deriveStockKitRole', () => {
  it('classifica como STANDALONE quando sem pai e sem componentes', () => {
    const role = deriveStockKitRole({ parentInventoryId: null, bundleComponentCount: 0 });
    expect(role).toBe('STANDALONE');
    expect(STOCK_KIT_ROLE_LABELS[role].label).toBe('Avulso');
  });

  it('classifica como KIT_PARENT quando sem pai e com componentes acoplados', () => {
    const role = deriveStockKitRole({ parentInventoryId: null, bundleComponentCount: 4 });
    expect(role).toBe('KIT_PARENT');
    expect(STOCK_KIT_ROLE_LABELS[role].shortLabel).toBe('Kit');
  });

  it('classifica como KIT_COMPONENT quando possui parentInventoryId', () => {
    const role = deriveStockKitRole({ parentInventoryId: 'parent-uuid', bundleComponentCount: 0 });
    expect(role).toBe('KIT_COMPONENT');
    expect(STOCK_KIT_ROLE_LABELS[role].label).toBe('Componente de kit');
  });

  it('prioriza KIT_COMPONENT mesmo se contagem de filhos for positiva', () => {
    const role = deriveStockKitRole({ parentInventoryId: 'parent-uuid', bundleComponentCount: 2 });
    expect(role).toBe('KIT_COMPONENT');
  });
});
