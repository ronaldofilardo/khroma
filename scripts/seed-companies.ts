import { type TenantTransaction } from '@/server/tenant-transaction';
import { encryptField, hashDocument } from '@/lib/encrypt';
import { CATALOG_COMPANIES } from '@/modules/catalog/catalog-seed-data';

export async function seedCompanies(tx: TenantTransaction): Promise<Map<string, string>> {
  const companyMap = new Map<string, string>();
  for (const company of CATALOG_COMPANIES) {
    const docHash = hashDocument(company.document);
    const existing = await tx.responsibleCompany.findUnique({
      where: { documentHash: docHash },
      select: { id: true },
    });
    if (existing !== null) {
      companyMap.set(company.name.toUpperCase(), existing.id);
    } else {
      const created = await tx.responsibleCompany.create({
        data: {
          name: company.name,
          documentEncrypted: encryptField(company.document),
          documentHash: docHash,
          active: true,
        },
        select: { id: true },
      });
      companyMap.set(company.name.toUpperCase(), created.id);
    }
  }
  return companyMap;
}
