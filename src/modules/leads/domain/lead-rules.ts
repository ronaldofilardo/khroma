/**
 * Regras puras de domínio para Leads e Roteamento por DDD (§6.3, D-27).
 * Sem efeito colateral, testáveis em memória.
 */

const VALID_DDDS = new Set([
  '11', '12', '13', '14', '15', '16', '17', '18', '19',
  '21', '22', '24', '27', '28',
  '31', '32', '33', '34', '35', '37', '38',
  '41', '42', '43', '44', '45', '46', '47', '48', '49',
  '51', '53', '54', '55',
  '61', '62', '63', '64', '65', '66', '67', '68', '69',
  '71', '73', '74', '75', '77', '79',
  '81', '82', '83', '84', '85', '86', '87', '88', '89',
  '91', '92', '93', '94', '95', '96', '97', '98', '99',
]);

/**
 * Extrai o código DDD (2 dígitos) a partir de um telefone brasileiro.
 * Suporta formatos: "+5511999998888", "(11) 99999-8888", "11999998888", etc.
 */
export function extractDddFromPhone(phone: string): string | null {
  const digits = phone.replace(/\D/g, '');

  let dddCandidate = '';
  if (digits.startsWith('55') && (digits.length === 12 || digits.length === 13)) {
    dddCandidate = digits.slice(2, 4);
  } else if (digits.length === 10 || digits.length === 11) {
    dddCandidate = digits.slice(0, 2);
  }

  return VALID_DDDS.has(dddCandidate) ? dddCandidate : null;
}

/**
 * Normaliza o telefone para formato canônico E.164 brasileiro (+55...).
 */
export function normalizePhoneE164(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('55') && (digits.length === 12 || digits.length === 13)) {
    return `+${digits}`;
  }
  if (digits.length === 10 || digits.length === 11) {
    return `+55${digits}`;
  }
  return phone.trim();
}

/**
 * Verifica se um lead é duplicado dentro de uma janela temporal (em horas).
 */
export function isDuplicateLead(
  lastCreatedAt: Date,
  now: Date = new Date(),
  windowHours = 24,
): boolean {
  const diffMs = Math.abs(now.getTime() - lastCreatedAt.getTime());
  const windowMs = windowHours * 60 * 60 * 1000;
  return diffMs <= windowMs;
}

export interface DddRouteCandidate {
  readonly ddd: string;
  readonly responsibleOrgId: string;
  readonly active: boolean;
}

type RoutingDecision =
  | { readonly status: 'ASSIGNED'; readonly assignedOrgId: string }
  | { readonly status: 'UNROUTED'; readonly assignedOrgId: null };

/**
 * Determina o destino do lead com base no DDD extraído e nas rotas ativas cadastradas.
 * Se não houver DDD ou não houver rota ativa para a região, vira UNROUTED para o SUPORTE.
 */
export function resolveLeadRouting(
  ddd: string | null,
  activeRoutes: readonly DddRouteCandidate[],
): RoutingDecision {
  if (ddd === null) {
    return { status: 'UNROUTED', assignedOrgId: null };
  }

  const matchedRoute = activeRoutes.find(
    (route) => route.ddd === ddd && route.active,
  );
  if (!matchedRoute) {
    return { status: 'UNROUTED', assignedOrgId: null };
  }

  return {
    status: 'ASSIGNED',
    assignedOrgId: matchedRoute.responsibleOrgId,
  };
}

/**
 * Valida se um gestor tem autorização e vínculo para delegar um lead a um integrador.
 * O integrador deve ter managerId igual ao gestorOrgId, e o lead deve estar sob a posse do gestor
 * ou de um integrador de sua carteira.
 */
export function canDelegateLeadToIntegrator(
  leadAssignedOrgId: string | null,
  gestorOrgId: string,
  targetIntegratorManagerId: string | null,
  isCurrentAssigneeSubordinate = false,
): boolean {
  if (targetIntegratorManagerId !== gestorOrgId) {
    return false;
  }
  const isDirectlyWithGestor = leadAssignedOrgId === gestorOrgId;
  return isDirectlyWithGestor || isCurrentAssigneeSubordinate;
}
