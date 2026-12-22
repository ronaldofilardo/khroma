export type SupplierExportLine = {
  readonly productCode: string;
  readonly productName: string;
  readonly quantity: number;
};

export type SupplierExportDocument = {
  readonly code: string;
  readonly supplierName: string;
  readonly issuedAtIso: string;
  readonly notes: string | null;
  readonly lines: readonly SupplierExportLine[];
};

const FORMULA_PREFIX = /^[=+\-@\t\r]/;

/** Neutraliza injeção de fórmulas em planilhas CSV (R-46 / SB-12). */
export function neutralizeCsvCell(rawValue: string | number): string {
  const text = String(rawValue);
  const safe = FORMULA_PREFIX.test(text) ? `'${text}` : text;
  if (safe.includes(';') || safe.includes('"') || safe.includes('\n') || safe.includes('\r')) {
    return `"${safe.replaceAll('"', '""')}"`;
  }
  return safe;
}

/** Gera CSV estritamente sigiloso: apenas código, produto e quantidade do pedido. */
export function buildSupplierPurchaseOrderCsv(doc: SupplierExportDocument): string {
  const header = ['Pedido', 'Data', 'Codigo Produto', 'Produto', 'Quantidade'].join(';');
  const rows = doc.lines.map((line) =>
    [
      neutralizeCsvCell(doc.code),
      neutralizeCsvCell(doc.issuedAtIso.slice(0, 10)),
      neutralizeCsvCell(line.productCode),
      neutralizeCsvCell(line.productName),
      neutralizeCsvCell(line.quantity),
    ].join(';'),
  );
  return [header, ...rows].join('\n');
}
