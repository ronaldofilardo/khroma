import type { NotificationSummaryDto } from './notification-types';

export type NotificationDisplayGroup = {
  readonly key: string;
  readonly primary: NotificationSummaryDto;
  readonly items: readonly NotificationSummaryDto[];
  readonly groupTitle: string;
  readonly groupSummary: string;
};

const GROUP_TITLES: Readonly<Record<string, string>> = {
  EQUIPMENT_REQUEST_ESCALATED: 'Pedidos encaminhados ao suporte',
  EQUIPMENT_REQUEST_CENTRAL: 'Pedidos no estoque central',
  EQUIPMENT_REQUEST_DISTRIBUTOR: 'Pedidos recebidos',
  COMODATO_PAYMENT_REPORTED: 'Pagamentos de comodato informados',
};

function extractGroupSuffix(title: string): string {
  const idx = title.lastIndexOf(' — ');
  return idx >= 0 ? title.slice(idx + 3).trim() : '';
}

function buildGroupTitle(primary: NotificationSummaryDto, suffix: string): string {
  const base = GROUP_TITLES[primary.type] ?? primary.title;
  return suffix ? `${base} — ${suffix}` : base;
}

function buildGroupSummary(items: readonly NotificationSummaryDto[]): string {
  const preview = items.slice(0, 2).map((entry) => entry.body).filter(Boolean).join(' · ');
  const rest = items.length > 2 ? ` · +${items.length - 2} item(ns)` : '';
  return preview ? `${items.length} pendências agrupadas · ${preview}${rest}` : `${items.length} pendências agrupadas.`;
}

/** Agrupa pendências do mesmo tipo/destino/origem na UI sem alterar a baixa individual no banco. */
export function groupNotificationsForDisplay(
  entries: readonly NotificationSummaryDto[],
): readonly NotificationDisplayGroup[] {
  const groups = new Map<string, { primary: NotificationSummaryDto; suffix: string; items: NotificationSummaryDto[] }>();
  const ordered: string[] = [];

  for (const entry of entries) {
    const suffix = entry.kind === 'PENDENCIA' ? extractGroupSuffix(entry.title) : '';
    const key = entry.kind === 'PENDENCIA'
      ? `${entry.type}::${entry.href}::${suffix}`
      : `single::${entry.recipientId}`;
    const existing = groups.get(key);
    if (existing) {
      existing.items.push(entry);
    } else {
      groups.set(key, { primary: entry, suffix, items: [entry] });
      ordered.push(key);
    }
  }

  return ordered.map((key) => {
    const group = groups.get(key)!;
    return {
      key,
      primary: group.primary,
      items: group.items,
      groupTitle: group.items.length > 1 ? buildGroupTitle(group.primary, group.suffix) : group.primary.title,
      groupSummary: group.items.length > 1 ? buildGroupSummary(group.items) : group.primary.body,
    };
  });
}
