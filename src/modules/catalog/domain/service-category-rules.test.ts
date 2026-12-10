import { describe, expect, it } from 'vitest';
import { CATALOG_PRODUCTS } from '@/modules/catalog/catalog-seed-data';
import { isCrmManagedServiceCode } from '@/modules/contracts/domain/consumer-crm';
import { FALLBACK_CATEGORY, groupServicesByCategory } from './service-category-rules';

describe('service-category-rules', () => {
  it('agrupa os 12 serviços ativos do catálogo nas 4 categorias sem sobras em outros', () => {
    const activeServices = CATALOG_PRODUCTS.filter(
      (product) => !product.isHardware && !isCrmManagedServiceCode(product.code),
    );
    const groups = groupServicesByCategory(activeServices);
    const groupedCount = groups.reduce((sum, group) => sum + group.services.length, 0);
    const hasOthers = groups.some((group) => group.id === FALLBACK_CATEGORY.id);

    expect(activeServices).toHaveLength(12);
    expect(groups).toHaveLength(4);
    expect(hasOthers).toBe(false);
    expect(groupedCount).toBe(12);
  });

  it('omite categorias vazias quando recebe apenas um subconjunto compatível', () => {
    const subset = [
      { code: 'KMS-0102', name: 'Portaria' },
      { code: 'KMS-0110', name: 'Mapa de Calor' },
    ];
    const groups = groupServicesByCategory(subset);

    expect(groups.map((group) => group.id)).toEqual([
      'acesso-identificacao',
      'analytics-inteligencia',
    ]);
  });

  it('direciona código desconhecido para a categoria fallback Outros Serviços', () => {
    const groups = groupServicesByCategory([{ code: 'KMS-9999', name: 'Novo Serviço' }]);

    expect(groups).toHaveLength(1);
    expect(groups[0]?.id).toBe(FALLBACK_CATEGORY.id);
    expect(groups[0]?.label).toBe('Outros Serviços');
  });
});
