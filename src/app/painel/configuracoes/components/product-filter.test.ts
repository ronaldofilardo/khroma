import { describe, it, expect } from 'vitest';
import type { ProductDto } from '@/app/painel/configuracoes/dto';
import { filterProducts } from './product-filter';

const SAMPLE_PRODUCTS: readonly ProductDto[] = [
  {
    id: '1',
    code: 'KME-0202',
    name: 'Totem Piso 2,5 MT',
    description: 'Totem metálico',
    isHardware: true,
    hasComodato: true,
    comodatoMonths: 24,
    active: true,
    hasCurrentPrice: true,
  },
  {
    id: '2',
    code: 'KMS-0104',
    name: 'Vigilância Colaborativa',
    description: 'Armazenamento em nuvem',
    isHardware: false,
    hasComodato: false,
    comodatoMonths: null,
    active: true,
    hasCurrentPrice: true,
  },
];

describe('filterProducts', () => {
  it('retorna todos os produtos quando os filtros estão em branco', () => {
    const result = filterProducts(SAMPLE_PRODUCTS, { codeQuery: '', nameQuery: '' });
    expect(result).toHaveLength(2);
  });

  it('filtra corretamente pelo código ignorando maiúsculas e minúsculas', () => {
    const result = filterProducts(SAMPLE_PRODUCTS, { codeQuery: 'kme', nameQuery: '' });
    expect(result).toHaveLength(1);
    expect(result[0]?.code).toBe('KME-0202');
  });

  it('filtra corretamente pelo nome do produto', () => {
    const result = filterProducts(SAMPLE_PRODUCTS, { codeQuery: '', nameQuery: 'vigilância' });
    expect(result).toHaveLength(1);
    expect(result[0]?.code).toBe('KMS-0104');
  });

  it('filtra combinando código e nome', () => {
    const match = filterProducts(SAMPLE_PRODUCTS, { codeQuery: 'KME', nameQuery: 'Totem' });
    expect(match).toHaveLength(1);
    const noMatch = filterProducts(SAMPLE_PRODUCTS, { codeQuery: 'KME', nameQuery: 'Vigilância' });
    expect(noMatch).toHaveLength(0);
  });
});
