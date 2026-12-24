import { describe, expect, it } from 'vitest';
import {
  parseBatchDispatchFormData,
  parseManualCentralDispatchFormData,
  parseSingleDispatchFormData,
} from './equipment-dispatch-schemas';

describe('equipment-dispatch-schemas', () => {
  it('parseSingleDispatchFormData faz parse de seriais e NF opcional', () => {
    const fd = new FormData();
    fd.append('requestId', 'req-1');
    fd.append('serialNumbers', 'S1, S2\nS3; S4');
    fd.append('transportInvoiceNumber', 'NF-99');
    const parsed = parseSingleDispatchFormData(fd);
    expect(parsed.serialNumbers).toEqual(['S1', 'S2', 'S3', 'S4']);
    expect(parsed.transportInvoiceNumber).toBe('NF-99');
  });

  it('parseSingleDispatchFormData rejeita ausência de seriais', () => {
    const fd = new FormData();
    fd.append('requestId', 'req-1');
    expect(() => parseSingleDispatchFormData(fd)).toThrow();
  });

  it('parseBatchDispatchFormData aceita seleção válida e rejeita vazia', () => {
    const ok = new FormData();
    ok.append('itemsJson', JSON.stringify([{ requestId: 'r-1', serialNumbers: ['S1'] }]));
    expect(parseBatchDispatchFormData(ok).entries).toHaveLength(1);

    const bad = new FormData();
    bad.append('itemsJson', '[]');
    expect(() => parseBatchDispatchFormData(bad)).toThrow();
  });

  it('parseManualCentralDispatchFormData aceita válido e rejeita sem distribuidor', () => {
    const ok = new FormData();
    ok.append('distributorOrgId', 'dist-1');
    ok.append('serialNumbers', 'S1, S2');
    expect(parseManualCentralDispatchFormData(ok).serialNumbers).toEqual(['S1', 'S2']);

    const bad = new FormData();
    bad.append('serialNumbers', 'S1');
    expect(() => parseManualCentralDispatchFormData(bad)).toThrow();
  });
});
