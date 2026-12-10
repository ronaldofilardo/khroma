import { describe, it, expect } from 'vitest';
import { CATALOG_COMPANIES, CATALOG_PRODUCTS } from './catalog-seed-data';
import { isValidCnpj } from '@/lib/cnpj';

describe('catalog-seed-data', () => {
  it('contém exatamente 4 empresas fornecedoras com CNPJs válidos', () => {
    expect(CATALOG_COMPANIES).toHaveLength(4);
    const documents = CATALOG_COMPANIES.map((company) => company.document);
    expect(isValidCnpj(documents[0] ?? '')).toBe(true);
    expect(isValidCnpj(documents[1] ?? '')).toBe(true);
    expect(isValidCnpj(documents[2] ?? '')).toBe(true);
    expect(isValidCnpj(documents[3] ?? '')).toBe(true);
  });

  it('contém exatamente 21 produtos e serviços cadastrados', () => {
    expect(CATALOG_PRODUCTS).toHaveLength(21);
  });

  it('valida prazos de comodato 24, 36 e 48 meses nos produtos base', () => {
    const kme0202 = CATALOG_PRODUCTS.find((product) => product.code === 'KME-0202');
    expect(kme0202?.hasComodato).toBe(true);
    expect(kme0202?.comodatoMonths).toEqual([24, 36, 48]);
  });

  it('valida assinatura básica e add-ons do Totem KME-0202', () => {
    const kme0202 = CATALOG_PRODUCTS.find((product) => product.code === 'KME-0202');
    const links = kme0202?.serviceLinks ?? [];
    const mandatory = links.filter((link) => link.kind === 'OBRIGATORIO');
    const optional = links.filter((link) => link.kind === 'OPCIONAL');
    expect(mandatory).toHaveLength(1);
    expect(mandatory[0]?.serviceCode).toBe('KMS-0104');
    expect(optional).toHaveLength(11);
  });

  it('valida assinatura básica dupla da Câmera IP KME-0205', () => {
    const camera = CATALOG_PRODUCTS.find((product) => product.code === 'KME-0205');
    const links = camera?.serviceLinks ?? [];
    const mandatory = links.filter((link) => link.kind === 'OBRIGATORIO');
    const codes = mandatory.map((link) => link.serviceCode);
    expect(codes).toContain('KMS-0102');
    expect(codes).toContain('KMS-0104');
  });

  it('valida os 13 serviços inclusos na básica do CRM KMC-0101 (sem KMS-0116)', () => {
    const crm = CATALOG_PRODUCTS.find((product) => product.code === 'KMC-0101');
    const links = crm?.serviceLinks ?? [];
    const mandatory = links.filter((link) => link.kind === 'OBRIGATORIO');
    const optional = links.filter((link) => link.kind === 'OPCIONAL');
    expect(mandatory).toHaveLength(13);
    expect(optional).toHaveLength(0);
  });

  it('classifica KMS-0116 como produto hardware com comodato e serviços de totem', () => {
    const totem = CATALOG_PRODUCTS.find((product) => product.code === 'KMS-0116');
    const links = totem?.serviceLinks ?? [];
    const mandatory = links.filter((link) => link.kind === 'OBRIGATORIO');
    const optional = links.filter((link) => link.kind === 'OPCIONAL');
    expect(totem).toMatchObject({ isHardware: true, hasComodato: true, comodatoMonths: [24, 36, 48] });
    expect(mandatory).toHaveLength(1);
    expect(mandatory[0]?.serviceCode).toBe('KMS-0104');
    expect(optional).toHaveLength(11);
  });
});
