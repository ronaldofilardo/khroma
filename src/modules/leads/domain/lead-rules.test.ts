import { describe, expect, it } from 'vitest';
import {
  canDelegateLeadToIntegrator,
  extractDddFromPhone,
  isDuplicateLead,
  normalizePhoneE164,
  resolveLeadRouting,
  type DddRouteCandidate,
} from './lead-rules';

describe('Regras de Leads & Roteamento por DDD', () => {
  describe('extractDddFromPhone', () => {
    it('extrai DDD com código do país +55', () => {
      expect(extractDddFromPhone('+55 (11) 98765-4321')).toBe('11');
      expect(extractDddFromPhone('+5521998877665')).toBe('21');
    });

    it('extrai DDD de número nacional sem código do país', () => {
      expect(extractDddFromPhone('(31) 98765-4321')).toBe('31');
      expect(extractDddFromPhone('4133334444')).toBe('41');
      expect(extractDddFromPhone('71 99999-8888')).toBe('71');
    });

    it('retorna null para DDD inválido ou formato incorreto', () => {
      expect(extractDddFromPhone('0012345678')).toBeNull(); // DDD 00 não existe
      expect(extractDddFromPhone('12345')).toBeNull(); // curto demais
      expect(extractDddFromPhone('')).toBeNull();
      expect(extractDddFromPhone('abc')).toBeNull();
    });
  });

  describe('normalizePhoneE164', () => {
    it('formata números nacionais para padrão E.164 (+55...) com 10 ou 11 dígitos', () => {
      expect(normalizePhoneE164('(11) 98765-4321')).toBe('+5511987654321');
      expect(normalizePhoneE164('11987654321')).toBe('+5511987654321');
      expect(normalizePhoneE164('4133334444')).toBe('+554133334444');
    });

    it('adiciona prefixo + para números que já possuem 55', () => {
      expect(normalizePhoneE164('5511987654321')).toBe('+5511987654321');
    });
  });

  describe('isDuplicateLead', () => {
    it('detecta duplicidade se dentro da janela de 24 horas', () => {
      const now = new Date('2026-11-21T12:00:00Z');
      const oneHourAgo = new Date('2026-11-21T11:00:00Z');
      expect(isDuplicateLead(oneHourAgo, now, 24)).toBe(true);
    });

    it('não considera duplicidade após o término da janela temporal', () => {
      const now = new Date('2026-11-21T12:00:00Z');
      const twoDaysAgo = new Date('2026-11-19T11:00:00Z');
      expect(isDuplicateLead(twoDaysAgo, now, 24)).toBe(false);
    });
  });

  describe('resolveLeadRouting', () => {
    const routes: DddRouteCandidate[] = [
      { ddd: '11', responsibleOrgId: 'org-gestor-sp', active: true },
      { ddd: '21', responsibleOrgId: 'org-integrador-rj', active: true },
      { ddd: '31', responsibleOrgId: 'org-inativa-mg', active: false },
    ];

    it('roteia para o parceiro responsável se houver rota ativa para o DDD', () => {
      const result = resolveLeadRouting('11', routes);
      expect(result.status).toBe('ASSIGNED');
      if (result.status === 'ASSIGNED') {
        expect(result.assignedOrgId).toBe('org-gestor-sp');
      }
    });

    it('marca UNROUTED quando a rota para o DDD está inativa', () => {
      const result = resolveLeadRouting('31', routes);
      expect(result.status).toBe('UNROUTED');
      expect(result.assignedOrgId).toBeNull();
    });

    it('marca UNROUTED quando o DDD não possui rota cadastrada', () => {
      const result = resolveLeadRouting('81', routes);
      expect(result.status).toBe('UNROUTED');
      expect(result.assignedOrgId).toBeNull();
    });

    it('marca UNROUTED quando o DDD é nulo (telefone sem DDD válido)', () => {
      const result = resolveLeadRouting(null, routes);
      expect(result.status).toBe('UNROUTED');
      expect(result.assignedOrgId).toBeNull();
    });
  });

  describe('canDelegateLeadToIntegrator', () => {
    const gestorId = 'gestor-sp-1';
    const integradorManagerId = 'gestor-sp-1';
    const anotherGestorId = 'gestor-rj-2';

    it('permite delegação quando o lead está com o gestor e o integrador pertence ao gestor', () => {
      expect(canDelegateLeadToIntegrator(gestorId, gestorId, integradorManagerId)).toBe(true);
    });

    it('permite reatribuição quando o lead está com um integrador subordinado do gestor', () => {
      expect(
        canDelegateLeadToIntegrator('outro-integrador-sp', gestorId, integradorManagerId, true),
      ).toBe(true);
    });

    it('rejeita delegação quando o integrador pertence a outro gestor', () => {
      expect(canDelegateLeadToIntegrator(gestorId, gestorId, anotherGestorId)).toBe(false);
    });

    it('rejeita delegação quando o lead não pertence ao gestor nem a um subordinado', () => {
      expect(
        canDelegateLeadToIntegrator('lead-alheio', gestorId, integradorManagerId, false),
      ).toBe(false);
    });
  });
});
