import { describe, it, expect } from 'vitest';
import { CATALOG_COMPANIES, CATALOG_PRODUCTS } from './catalog-seed-data';
import { CATALOG_TERM_PRICES } from './catalog-seed-term-prices';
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

  it('contém exatamente 22 produtos e serviços cadastrados com tabela 24/36/48m', () => {
    expect(CATALOG_PRODUCTS).toHaveLength(22);
    expect(Object.keys(CATALOG_TERM_PRICES)).toHaveLength(22);
  });

  it('valida prazos de comodato 24, 36 e 48 meses nos produtos base', () => {
    const kme0202 = CATALOG_PRODUCTS.find((product) => product.code === 'KME-0202');
    expect(kme0202?.hasComodato).toBe(true);
    expect(kme0202?.comodatoMonths).toEqual([24, 36, 48]);
  });

  it('garante que Painel Led e Midia Outdoor não possuem vínculos de serviços', () => {
    const nonCameraCodes = ['KME-0201', 'KMS-0116'];
    const linkedCounts = nonCameraCodes.map(
      (code) => CATALOG_PRODUCTS.find((product) => product.code === code)?.serviceLinks?.length ?? 0,
    );
    expect(linkedCounts).toEqual([0, 0]);
  });

  it('garante que somente a Câmera IP KME-0205 possui vínculos de serviços (sem KMS-0101)', () => {
    const nonCameraCodes = ['KME-0201', 'KME-0202', 'KME-0203', 'KME-0204', 'KME-0206', 'KME-0207', 'KMS-0116'];
    const linkedCounts = nonCameraCodes.map(
      (code) => CATALOG_PRODUCTS.find((product) => product.code === code)?.serviceLinks?.length ?? 0,
    );
    expect(linkedCounts).toEqual([0, 0, 0, 0, 0, 0, 0]);
    const cameraLinks = CATALOG_PRODUCTS.find((product) => product.code === 'KME-0205')?.serviceLinks ?? [];
    expect(cameraLinks.some((link) => link.serviceCode === 'KMS-0101')).toBe(false);
  });

  it('atribui hardwareCategory correto para todos os hardwares do seed', () => {
    expect(CATALOG_PRODUCTS.find((product) => product.code === 'KME-0205')?.hardwareCategory).toBe('CAMERA');
    expect(CATALOG_PRODUCTS.find((product) => product.code === 'KME-0206')?.hardwareCategory).toBe('CONECTIVIDADE');
    expect(CATALOG_PRODUCTS.find((product) => product.code === 'KME-0207')?.hardwareCategory).toBe('CONECTIVIDADE');
    expect(CATALOG_PRODUCTS.find((product) => product.code === 'KME-0202')?.hardwareCategory).toBe('TOTEM');
    expect(CATALOG_PRODUCTS.find((product) => product.code === 'KME-0201')?.hardwareCategory).toBe('PAINEL');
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

  it('classifica KMS-0116 como produto hardware com comodato sem vínculos de serviço', () => {
    const totem = CATALOG_PRODUCTS.find((product) => product.code === 'KMS-0116');
    expect(totem).toMatchObject({ isHardware: true, hasComodato: true, comodatoMonths: [24, 36, 48] });
    expect(totem?.serviceLinks ?? []).toHaveLength(0);
  });
});
