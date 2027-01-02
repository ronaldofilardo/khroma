import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import {
  linkDistributionLinesToInvoice,
  upsertValidatedDistributionInvoice,
} from './distribution-invoice-upsert';

const executeRaw = vi.fn();
const tx = { $executeRaw: executeRaw } as unknown as TenantTransaction;

describe('distribution-invoice-upsert', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('usa conflito por actor_company_id para fornecedor', async () => {
    await upsertValidatedDistributionInvoice(tx, {
      invoiceId: 'inv-1', period: '2026-12', actorCompanyId: 'comp-1', actorOrgId: null,
      invoiceNumber: 'NF-1', invoiceAmount: 100, validatedBy: 'u-1', now: new Date(),
    });
    const sql = (executeRaw.mock.calls[0]?.[0] as TemplateStringsArray).join('?');
    expect(sql).toContain('ON CONFLICT ("period", "actor_company_id", "invoice_number")');
  });

  it('usa índice parcial por actor_org_id para gestor', async () => {
    await upsertValidatedDistributionInvoice(tx, {
      invoiceId: 'inv-2', period: '2026-12', actorCompanyId: null, actorOrgId: 'org-a',
      invoiceNumber: 'NF-1', invoiceAmount: 100, validatedBy: 'u-1', now: new Date(),
    });
    const sql = (executeRaw.mock.calls[0]?.[0] as TemplateStringsArray).join('?');
    expect(sql).toContain('ON CONFLICT ("period", "actor_org_id", "invoice_number") WHERE "actor_org_id" IS NOT NULL');
  });

  it('vincula linhas de gestor filtrando actor_company_id IS NULL e actor_org_id', async () => {
    await linkDistributionLinesToInvoice(tx, {
      period: '2026-12', invoiceNumber: 'NF-1', actorCompanyId: null, actorOrgId: 'org-a', lineIds: ['l-1'],
    });
    const sql = (executeRaw.mock.calls[0]?.[0] as TemplateStringsArray).join('?');
    expect(sql).toContain('"actor_company_id" IS NULL');
    expect(sql).toContain('"actor_org_id" = ?::uuid');
  });
});
