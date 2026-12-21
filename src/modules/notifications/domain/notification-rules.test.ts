import { describe, expect, it } from 'vitest';
import { hasRolePermission } from '@/server/role-permissions';
import type { Permission } from '@/server/permissions';
import {
  canMuteNotificationType,
  listMutableNotificationTypes,
} from './notification-catalog-rules';
import { sanitizeNotificationHref } from './notification-href-rules';
import { resolveEligibleRoles } from './notification-recipient-rules';
import type { NotificationRole } from './notification-types';

const checkPermission = (role: NotificationRole, permission: string): boolean =>
  hasRolePermission(role, permission as Permission);

describe('notification domain rules', () => {
  it('exclui ESTOQUISTA de notificações e permissões', () => {
    expect(hasRolePermission('ESTOQUISTA', 'notification:read')).toBe(false);
    expect(hasRolePermission('ESTOQUISTA', 'notification:manage')).toBe(false);
    expect(resolveEligibleRoles('EQUIPMENT_REQUEST_CENTRAL', checkPermission)).toEqual(['SUPORTE']);
  });

  it('mantém FUNCIONARIO fora de todos os eventos financeiros', () => {
    expect(resolveEligibleRoles('PAYMENT_CONFIRMED', checkPermission)).toEqual(['INTEGRADOR']);
    expect(resolveEligibleRoles('CLOSING_REPORT_EMITTED', checkPermission)).toEqual(['INTEGRADOR']);
    expect(resolveEligibleRoles('INTEGRATOR_ASAAS_PAID', checkPermission)).toEqual(['INTEGRADOR']);
    expect(resolveEligibleRoles('EQUIPMENT_AWAITING_INSTALL', checkPermission)).toEqual(['FUNCIONARIO']);
  });

  it('filtra COORDENADOR apenas para o que o RBAC permite executar', () => {
    expect(resolveEligibleRoles('LEAD_ASSIGNED_GESTOR', checkPermission)).toEqual(['GESTOR']);
    expect(resolveEligibleRoles('CLOSING_DISPUTE_OPENED', checkPermission)).toEqual(['SUPORTE', 'GESTOR']);
    expect(resolveEligibleRoles('ACCOUNT_STATUS_CHANGED', checkPermission)).toContain('COORDENADOR');
  });

  it('permite silenciar apenas AVISO, nunca PENDENCIA', () => {
    expect(canMuteNotificationType('PAYMENT_CONFIRMED')).toBe(true);
    expect(canMuteNotificationType('FIRST_LICENSE_BOLETO_REQUESTED')).toBe(false);
    expect(canMuteNotificationType('CLOSING_REPORT_EMITTED')).toBe(false);
  });

  it('lista somente tipos de aviso silenciáveis para o perfil informado', () => {
    const funcionarioTypes = listMutableNotificationTypes('FUNCIONARIO', checkPermission);
    expect(funcionarioTypes.map((entry) => entry.type)).toEqual(['ACCOUNT_STATUS_CHANGED']);
  });

  it('sanitiza deep-links e bloqueia open-redirect externo', () => {
    expect(sanitizeNotificationHref('/painel/faturamento?tab=fechamentos')).toBe('/painel/faturamento?tab=fechamentos');
    expect(sanitizeNotificationHref('https://evil.example/phish')).toBe('/painel/notificacoes');
    expect(sanitizeNotificationHref('//evil.example/painel')).toBe('/painel/notificacoes');
    expect(sanitizeNotificationHref('/painel-fake')).toBe('/painel/notificacoes');
    expect(sanitizeNotificationHref('')).toBe('/painel/notificacoes');
  });
});
