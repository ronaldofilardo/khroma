import { describe, expect, it } from 'vitest';
import {
  getRequiredDocumentTypesForUser,
  requiresAcceptance,
} from './acceptance-policy-rules';

describe('acceptance-policy-rules', () => {
  it('exige aceite de todos os perfis com login, exceto ESTOQUISTA', () => {
    expect(requiresAcceptance('SUPORTE')).toBe(true);
    expect(requiresAcceptance('GESTOR')).toBe(true);
    expect(requiresAcceptance('COORDENADOR')).toBe(true);
    expect(requiresAcceptance('INTEGRADOR')).toBe(true);
    expect(requiresAcceptance('FUNCIONARIO')).toBe(true);
    expect(requiresAcceptance('ESTOQUISTA')).toBe(false);
  });

  it('retorna documentos específicos para SUPORTE, GESTOR, COORDENADOR e FUNCIONARIO', () => {
    expect(getRequiredDocumentTypesForUser('SUPORTE', false)).toEqual(['POLITICA_INTERNA_SUPORTE']);
    expect(getRequiredDocumentTypesForUser('GESTOR', false)).toEqual([
      'TERMOS_DE_USO', 'POLITICA_PRIVACIDADE', 'TERMOS_ANEXO_GESTOR', 'CONTRATO_GESTOR',
    ]);
    expect(getRequiredDocumentTypesForUser('COORDENADOR', false)).toEqual([
      'TERMOS_DE_USO', 'POLITICA_PRIVACIDADE', 'TERMOS_ANEXO_COORDENADOR',
    ]);
    expect(getRequiredDocumentTypesForUser('FUNCIONARIO', false)).toEqual([
      'TERMOS_DE_USO', 'POLITICA_PRIVACIDADE', 'TERMOS_ANEXO_FUNCIONARIO',
    ]);
  });

  it('exige CONTRATO_GESTOR_INTEGRADOR apenas quando o integrador tem gestor', () => {
    expect(getRequiredDocumentTypesForUser('INTEGRADOR', false)).not.toContain('CONTRATO_GESTOR_INTEGRADOR');
    expect(getRequiredDocumentTypesForUser('INTEGRADOR', true)).toContain('CONTRATO_GESTOR_INTEGRADOR');
  });

  it('não retorna documentos obrigatórios para ESTOQUISTA', () => {
    expect(getRequiredDocumentTypesForUser('ESTOQUISTA', false)).toEqual([]);
  });
});
