import { describe, expect, it } from 'vitest';
import { buildClosingReportsCsv, escapeCsvCell } from './closing-csv-rules';

describe('closing-csv-rules', () => {
  it('neutraliza fórmulas potencialmente perigosas em células CSV', () => {
    expect(escapeCsvCell('=SUM(A1:A2)')).toBe('"\'=SUM(A1:A2)"');
    expect(escapeCsvCell('+100')).toBe('"\'+100"');
    expect(escapeCsvCell('-cmd')).toBe('"\'-cmd"');
    expect(escapeCsvCell('@evil')).toBe('"\'@evil"');
    expect(escapeCsvCell('Integrador "Alpha"')).toBe('"Integrador ""Alpha"""');
  });

  it('gera CSV com cabeçalho e valores bruto, retido e líquido', () => {
    const csv = buildClosingReportsCsv(
      [
        {
          organizationId: 'org-1',
          period: '2026-11',
          version: 2,
          status: 'AGUARDANDO_PAGAMENTO',
          cutoffDate: new Date('2026-11-25T12:00:00.000Z'),
          dueDate: new Date('2026-12-10T12:00:00.000Z'),
          totalAmount: '150.00',
          heldAmount: '50.00',
          lines: [{}, {}],
        },
      ],
      { 'org-1': 'Empresa Alfa' },
    );

    expect(csv).toContain('"Integrador","Periodo","Versao","Status"');
    expect(csv).toContain('"Empresa Alfa","2026-11","2","AGUARDANDO_PAGAMENTO","2026-11-25","2026-12-10","150.00","50.00","100.00","2"');
  });
});
