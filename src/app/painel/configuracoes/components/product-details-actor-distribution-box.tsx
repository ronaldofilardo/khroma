'use client';

import { formatMoney } from '@/lib/format';
import type { LinkDto, ParticipationDto } from '@/app/painel/configuracoes/dto';

const CANONICAL_ROLES = ['KHROMA', 'XEQMATE', 'SIERRA', 'MKT', 'OMNI', 'GESTOR'] as const;

function pickRuleForRole(
  participations: readonly ParticipationDto[],
  targetRole: string,
): ParticipationDto | undefined {
  const matches = participations.filter((rule) => rule.role.toUpperCase() === targetRole);
  return matches.find((rule) => rule.usable) ?? matches[0];
}

function buildRoleList(participations: readonly ParticipationDto[]): string[] {
  const known = new Set<string>(CANONICAL_ROLES);
  const extras = participations
    .map((rule) => rule.role.toUpperCase())
    .filter((role, index, all) => !known.has(role) && all.indexOf(role) === index);
  return [...CANONICAL_ROLES, ...extras];
}

function formatRoleAmount(rule: ParticipationDto | undefined, role: string): string {
  if (!rule) return '—';
  const base = formatMoney(rule.shareAmount);
  return role === 'GESTOR' && rule.sharePercent > 0 ? `${base} (${rule.sharePercent}%)` : base;
}

export function ProductDetailsActorDistributionBox({
  productLinks,
  productParticipations,
}: {
  readonly productLinks: readonly LinkDto[];
  readonly productParticipations: readonly ParticipationDto[];
}) {
  const vigentLinks = productLinks.filter((link) => link.vigent);
  const closedCount = productLinks.length - vigentLinks.length;
  const roles = buildRoleList(productParticipations);

  return (
    <div className="flex flex-col gap-2.5 rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-2.5">
      <div>
        <div className="mb-1.5 flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-1">
          <span className="text-[11px] font-semibold text-[var(--color-text-primary)]">
            Fornecedor Fornecedor Vigente:
          </span>
          {closedCount > 0 && (
            <span className="text-[10px] text-[var(--color-text-muted)]">
              +{closedCount} encerrado(s)
            </span>
          )}
        </div>
        {vigentLinks.length === 0 ? (
          <span className="text-[11px] text-[var(--color-text-muted)]">Nenhumo Fornecedor vigente.</span>
        ) : (
          <div className="flex flex-col gap-1 text-[11px]">
            {vigentLinks.map((link) => (
              <div key={link.id} className="flex items-center justify-between">
                <span className="font-medium text-[var(--color-text-primary)]">{link.companyName}</span>
                <div className="flex items-center gap-2">
                  {link.repassAmount > 0 && (
                    <span className="font-mono text-[var(--color-text-secondary)]">
                      {formatMoney(link.repassAmount)}
                    </span>
                  )}
                  <span className="font-bold text-[var(--status-active-text)]">Vigente</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <span className="mb-1.5 block border-b border-[var(--color-border-subtle)] pb-1 text-[11px] font-semibold text-[var(--color-text-primary)]">
          Distribuição por Ator:
        </span>
        <div className="flex flex-col gap-1 text-[11px]">
          {roles.map((role) => {
            const rule = pickRuleForRole(productParticipations, role);
            const statusLabel = rule ? (rule.usable ? 'Em uso' : rule.status) : '—';
            const statusCls = rule?.usable
              ? 'font-bold text-[var(--status-active-text)]'
              : 'text-[var(--color-text-muted)]';

            return (
              <div
                key={role}
                className="flex items-center justify-between border-b border-[var(--color-border-subtle)]/50 pb-0.5 last:border-b-0"
              >
                <span className="font-medium text-[var(--color-text-primary)]">
                  {role === 'GESTOR' ? 'GESTOR [%]' : role}
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-semibold text-[var(--color-text-primary)]">
                    {formatRoleAmount(rule, role)}
                  </span>
                  <span className={`min-w-12 text-right text-[10px] ${statusCls}`}>{statusLabel}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
