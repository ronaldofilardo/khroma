import { describe, expect, it } from 'vitest';
import {
  buildAcceptanceReportRows,
  getPendingVersions,
  getUnconfirmedVersionIds,
} from './acceptance-rules';

const TERMS = { id: 'v-terms', type: 'TERMOS_DE_USO', title: 'Termos de uso', version: '2.0', content: 'Termos' };
const PRIVACY = { id: 'v-privacy', type: 'POLITICA_PRIVACIDADE', title: 'Política', version: '1.0', content: 'Política' };
const SUPPORT_POLICY = { id: 'v-sup', type: 'POLITICA_INTERNA_SUPORTE', title: 'Política SUPORTE', version: '1.0', content: 'Interna' };

describe('acceptance-rules', () => {
  it('separa as versões ainda não aceitas', () => {
    expect(getPendingVersions([TERMS, PRIVACY], new Set(['v-terms']))).toEqual([PRIVACY]);
  });

  it('aponta pendências que não foram confirmadas no envio', () => {
    expect(getUnconfirmedVersionIds([TERMS, PRIVACY], ['v-terms'])).toEqual(['v-privacy']);
    expect(getUnconfirmedVersionIds([TERMS], ['v-terms'])).toEqual([]);
  });

  it('monta o relatório filtrando documentos pelo perfil do usuário', () => {
    const rows = buildAcceptanceReportRows(
      [
        { id: 'u-1', fullName: 'Ana', email: 'ana@x.app', role: 'GESTOR', organizationName: 'Sul', hasManager: false },
        { id: 'u-2', fullName: 'Beto', email: 'beto@x.app', role: 'SUPORTE', organizationName: 'KHROMA', hasManager: false },
      ],
      [TERMS, PRIVACY, SUPPORT_POLICY],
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
      {
        userId: 'u-2',
        fullName: 'Beto',
        email: 'beto@x.app',
        role: 'SUPORTE',
        organizationName: 'KHROMA',
        pendingTypes: ['POLITICA_INTERNA_SUPORTE'],
      },
    ]);
  });
});
