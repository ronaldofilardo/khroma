import { describe, expect, it } from 'vitest';
import {
  canResolveEquipmentRequest,
  resolveEquipmentRequestDestination,
  validateEquipmentRequestInput,
} from './request-rules';

describe('request-rules', () => {
  it('encaminha para o Gestor quando este for Distribuidor credenciado', () => {
    const res = resolveEquipmentRequestDestination({
      managerId: 'gestor-uuid',
      manager: { id: 'gestor-uuid', name: 'Distribuidor SP', isDistributor: true },
    });
    expect(res.destination).toBe('GESTOR_DISTRIBUIDOR');
    expect(res.targetOrgId).toBe('gestor-uuid');
    expect(res.targetName).toContain('Distribuidor SP');
  });

  it('encaminha diretamente ao Suporte Central quando o Gestor não for Distribuidor', () => {
    const res = resolveEquipmentRequestDestination({
      managerId: 'gestor-uuid',
      manager: { id: 'gestor-uuid', name: 'Gestor Não Distribuidor', isDistributor: false },
    });
    expect(res.destination).toBe('SUPORTE_CENTRAL');
    expect(res.targetOrgId).toBeNull();
    expect(res.targetName).toBe('Suporte Central Khroma');
  });

  it('encaminha ao Suporte Central quando a organização não possuir Gestor', () => {
    const res = resolveEquipmentRequestDestination({ managerId: null, manager: null });
    expect(res.destination).toBe('SUPORTE_CENTRAL');
    expect(res.targetOrgId).toBeNull();
  });

  it('valida quantidades válidas e inválidas', () => {
    expect(validateEquipmentRequestInput(5).valid).toBe(true);
    expect(validateEquipmentRequestInput(0).valid).toBe(false);
    expect(validateEquipmentRequestInput(-1).valid).toBe(false);
    expect(validateEquipmentRequestInput(150).valid).toBe(false);
  });

  it('avalia permissões de resolução de pedidos com rigor multi-tenant', () => {
    const reqDist = {
      destination: 'GESTOR_DISTRIBUIDOR',
      targetOrgId: 'dist-org-1',
      requesterOrgId: 'integrator-org-1',
      status: 'PENDENTE',
    };

    // Suporte pode atender qualquer pedido pendente
    expect(canResolveEquipmentRequest(reqDist, { organizationId: 'suporte-org', role: 'SUPORTE' }, 'ATENDIDO')).toBe(true);

    // Gestor alvo pode atender seu próprio pedido
    expect(canResolveEquipmentRequest(reqDist, { organizationId: 'dist-org-1', role: 'GESTOR' }, 'ATENDIDO')).toBe(true);
    expect(canResolveEquipmentRequest(reqDist, { organizationId: 'dist-org-1', role: 'GESTOR' }, 'RECUSADO')).toBe(true);

    // Gestor intruso NÃO pode atender pedido de outro distribuidor
    expect(canResolveEquipmentRequest(reqDist, { organizationId: 'dist-org-2', role: 'GESTOR' }, 'ATENDIDO')).toBe(false);

    // Solicitante pode cancelar seu próprio pedido
    expect(canResolveEquipmentRequest(reqDist, { organizationId: 'integrator-org-1', role: 'INTEGRADOR' }, 'CANCELADO')).toBe(true);

    // Terceiro não pode cancelar
    expect(canResolveEquipmentRequest(reqDist, { organizationId: 'integrator-org-2', role: 'INTEGRADOR' }, 'CANCELADO')).toBe(false);

    // Pedido já resolvido não aceita nova resolução
    const resolvedReq = { ...reqDist, status: 'ATENDIDO' };
    expect(canResolveEquipmentRequest(resolvedReq, { organizationId: 'dist-org-1', role: 'GESTOR' }, 'ATENDIDO')).toBe(false);
  });
});
