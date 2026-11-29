import { describe, expect, it } from 'vitest';
import {
  findCurrentLicensePrice,
  findCurrentPolicy,
  getVigencyConflictError,
  hasCurrentLicensePrice,
  isVigent,
} from './catalog-vigency-rules';
import { getUsableParticipations } from './catalog-participation-rules';

const AT = new Date('2026-06-15T12:00:00.000Z');

function window(validFrom: string, validTo: string | null) {
  return { validFrom: new Date(validFrom), validTo: validTo === null ? null : new Date(validTo) };
}

describe('isVigent (vigência [início, fim))', () => {
  it('está vigente entre o início e o fim', () => {
    expect(isVigent(window('2026-01-01T00:00:00Z', null), AT)).toBe(true);
    expect(isVigent(window('2026-01-01T00:00:00Z', '2026-12-31T00:00:00Z'), AT)).toBe(true);
  });

  it('não está vigente antes do início ou após o fim', () => {
    expect(isVigent(window('2026-07-01T00:00:00Z', null), AT)).toBe(false);
    expect(isVigent(window('2026-01-01T00:00:00Z', '2026-06-01T00:00:00Z'), AT)).toBe(false);
  });

  it('o fim é exclusivo: na data de término não está mais vigente', () => {
    expect(isVigent(window('2026-01-01T00:00:00Z', '2026-06-15T12:00:00Z'), AT)).toBe(false);
  });
});

describe('findCurrentLicensePrice / hasCurrentLicensePrice (D-16, preço 1:1)', () => {
  const older = { ...window('2026-01-01T00:00:00Z', '2026-05-01T00:00:00Z'), amount: 90 };
  const current = { ...window('2026-05-01T00:00:00Z', null), amount: 120 };

  it('retorna o preço vigente quando existe', () => {
    expect(findCurrentLicensePrice([older, current], AT)?.amount).toBe(120);
    expect(hasCurrentLicensePrice([older, current], AT)).toBe(true);
  });

  it('sem preço vigente o licenciamento é recusado', () => {
    expect(findCurrentLicensePrice([older], AT)).toBeNull();
    expect(hasCurrentLicensePrice([older], AT)).toBe(false);
    expect(hasCurrentLicensePrice([], AT)).toBe(false);
  });

  it('preço futuro ainda não é o vigente', () => {
    const future = { ...window('2026-08-01T00:00:00Z', null), amount: 150 };
    expect(findCurrentLicensePrice([current, future], AT)?.amount).toBe(120);
  });
});

describe('getUsableParticipations (regra não aprovada não é usada)', () => {
  const approved = {
    ...window('2026-01-01T00:00:00Z', null),
    status: 'APROVADA' as const,
    label: 'aprovada',
  };
  const draft = {
    ...window('2026-01-01T00:00:00Z', null),
    status: 'RASCUNHO' as const,
    label: 'rascunho',
  };
  const expired = {
    ...window('2026-01-01T00:00:00Z', '2026-03-01T00:00:00Z'),
    status: 'APROVADA' as const,
    label: 'expirada',
  };

  it('só regras APROVadas e vigentes entram', () => {
    const usable = getUsableParticipations([approved, draft, expired], AT);
    expect(usable.map((rule) => rule.label)).toEqual(['aprovada']);
  });

  it('sem regras aprovadas a lista fica vazia', () => {
    expect(getUsableParticipations([draft], AT)).toEqual([]);
  });
});

describe('findCurrentPolicy (política de inadimplência vigente)', () => {
  it('retorna a janela aberta mais recente', () => {
    const v1 = window('2026-01-01T00:00:00Z', '2026-05-01T00:00:00Z');
    const v2 = window('2026-05-01T00:00:00Z', null);
    expect(findCurrentPolicy([v1, v2], AT)).toBe(v2);
  });

  it('retorna null quando nenhuma está vigente', () => {
    const future = window('2026-07-01T00:00:00Z', null);
    expect(findCurrentPolicy([future], AT)).toBeNull();
  });
});

describe('getVigencyConflictError', () => {
  const open = window('2026-05-01T00:00:00Z', null);

  it('aceita nova vigência depois da atual', () => {
    expect(getVigencyConflictError(new Date('2026-07-01T00:00:00Z'), open)).toBeNull();
  });

  it('recusa nova vigência na mesma data ou antes da atual', () => {
    expect(getVigencyConflictError(new Date('2026-05-01T00:00:00Z'), open)).toContain(
      'depois da vigência atual',
    );
    expect(getVigencyConflictError(new Date('2026-04-01T00:00:00Z'), open)).not.toBeNull();
  });

  it('sem janela aberta não há conflito', () => {
    expect(getVigencyConflictError(new Date('2026-01-01T00:00:00Z'), null)).toBeNull();
  });
});
