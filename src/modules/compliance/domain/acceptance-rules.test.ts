import { describe, expect, it } from 'vitest';
import {
  buildAcceptanceReportRows,
  getPendingVersions,
  getUnconfirmedVersionIds,
  requiresAcceptance,
} from './acceptance-rules';

const TERMS = { id: 'v-terms', type: 'TERMOS_DE_USO', title: 'Termos de uso', version: '2.0', content: 'Termos' };
const PRIVACY = { id: 'v-privacy', type: 'POLITICA_PRIVACIDADE', title: 'Política', version: '1.0', content: 'Política' };

describe('acceptance-rules', () => {
  it('exige aceite de gestor e integrador, e não do SUPORTE', () => {
    expect(requiresAcceptance('GESTOR')).toBe(true);
    expect(requiresAcceptance('INTEGRADOR')).toBe(true);
    expect(requiresAcceptance('SUPORTE')).toBe(false);
  });

  it('separa as versões ainda não aceitas', () => {
    expect(getPendingVersions([TERMS, PRIVACY], new Set(['v-terms']))).toEqual([PRIVACY]);
  });

  it('aponta pendências que não foram confirmadas no envio', () => {
    expect(getUnconfirmedVersionIds([TERMS, PRIVACY], ['v-terms'])).toEqual(['v-privacy']);
    expect(getUnconfirmedVersionIds([TERMS], ['v-terms'])).toEqual([]);
  });

  it('monta o relatório com as pendências de cada usuário', () => {
    const rows = buildAcceptanceReportRows(
      [{ id: 'u-1', fullName: 'Ana', email: 'ana@x.app', role: 'GESTOR', organizationName: 'Sul' }],
      [TERMS, PRIVACY],
      [{ userId: 'u-1', versionId: 'v-terms' }],
    );
    expect(rows).toEqual([
      {
        userId: 'u-1',
        fullName: 'Ana',
        email: 'ana@x.app',
        role: 'GESTOR',
        organizationName: 'Sul',
        pendingTypes: ['POLITICA_PRIVACIDADE'],
      },
    ]);
  });
});
