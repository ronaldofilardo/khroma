import { describe, expect, it } from 'vitest';
import { canAcceptDocumentVersion, isServiceAllowedForMinor } from './compliance-rules';

describe('Regras de Compliance & Menores', () => {
  describe('canAcceptDocumentVersion', () => {
    it('permite aceite para versão VIGENTE', () => {
      expect(canAcceptDocumentVersion('VIGENTE')).toBe(true);
    });

    it('permite aceite sob aviso para versão PENDENTE_VALIDACAO_JURIDICA', () => {
      expect(canAcceptDocumentVersion('PENDENTE_VALIDACAO_JURIDICA')).toBe(true);
    });

    it('rejeita aceite para versão em RASCUNHO', () => {
      expect(canAcceptDocumentVersion('RASCUNHO')).toBe(false);
    });

    it('rejeita aceite para versão SUBSTITUIDA', () => {
      expect(canAcceptDocumentVersion('SUBSTITUIDA')).toBe(false);
    });
  });

  describe('isServiceAllowedForMinor', () => {
    it('permite serviço quando o vínculo do responsável está ativo e verificado', () => {
      const allowed = isServiceAllowedForMinor({
        active: true,
        verifiedAt: new Date('2026-11-20T10:00:00Z'),
      });
      expect(allowed).toBe(true);
    });

    it('bloqueia serviço se o vínculo do responsável estiver inativo', () => {
      const allowed = isServiceAllowedForMinor({
        active: false,
        verifiedAt: new Date('2026-11-20T10:00:00Z'),
      });
      expect(allowed).toBe(false);
    });

    it('bloqueia serviço se o vínculo do responsável não tiver sido verificado', () => {
      const allowed = isServiceAllowedForMinor({
        active: true,
        verifiedAt: null,
      });
      expect(allowed).toBe(false);
    });
  });
});
