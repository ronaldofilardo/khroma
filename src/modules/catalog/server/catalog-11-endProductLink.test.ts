import { beforeEach, describe, expect, it } from 'vitest';
import { harness } from './catalog-test-harness';
import { LINK_ID, OPENED_AT, FUTURE_VIGENCY, productRecord, companyRecord, buildSession } from './catalog-test-data';
import { endProductLink } from './product-link-end-service';

beforeEach(() => {
  harness.tx = harness.createTx();
  harness.permissions.length = 0;
});

describe('endProductLink (Vínculos)', () => {
  const openLink = {
    id: LINK_ID,
    validFrom: OPENED_AT,
    validTo: null,
    product: { ...productRecord },
    company: { ...companyRecord },
  };

  it('encerra no fim de vigência informado e audita', async () => {
    harness.tx.productCompanyLink.findUnique.mockResolvedValue(openLink);
    harness.tx.productCompanyLink.update.mockResolvedValue({
      ...openLink,
      validTo: new Date(`${FUTURE_VIGENCY}T00:00:00.000Z`),
    });

    await endProductLink(buildSession(), { linkId: LINK_ID, validTo: FUTURE_VIGENCY });

    expect(harness.tx.productCompanyLink.update).toHaveBeenCalledWith({
      where: { id: LINK_ID },
      data: { validTo: new Date(`${FUTURE_VIGENCY}T00:00:00.000Z`) },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'END_PRODUCT_LINK' }),
    });
  });

  it('usa a data atual quando a vigência final não é informada', async () => {
    harness.tx.productCompanyLink.findUnique.mockResolvedValue(openLink);
    harness.tx.productCompanyLink.update.mockResolvedValue(openLink);

    await endProductLink(buildSession(), { linkId: LINK_ID });

    expect(harness.tx.productCompanyLink.update).toHaveBeenCalledWith({
      where: { id: LINK_ID },
      data: { validTo: expect.any(Date) },
    });
  });

  it('recusa vínculo inexistente', async () => {
    harness.tx.productCompanyLink.findUnique.mockResolvedValue(null);

    await expect(endProductLink(buildSession(), { linkId: LINK_ID })).rejects.toMatchObject({
      code: 'NOT_FOUND',
      message: 'Vínculo não encontrado.',
    });
  });

  it('recusa encerrar vínculo já encerrado', async () => {
    harness.tx.productCompanyLink.findUnique.mockResolvedValue({
      ...openLink,
      validTo: new Date(`${FUTURE_VIGENCY}T00:00:00.000Z`),
    });

    await expect(endProductLink(buildSession(), { linkId: LINK_ID })).rejects.toMatchObject({
      code: 'CONFLICT',
      message: 'Vínculo já encerrado.',
    });
  });

  it('recusa fim de vigência anterior ao início', async () => {
    harness.tx.productCompanyLink.findUnique.mockResolvedValue(openLink);

    await expect(
      endProductLink(buildSession(), { linkId: LINK_ID, validTo: '2026-05-01' }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Data de encerramento não pode ser anterior ao início da vigência.',
    });
  });

  it('recusa papel sem config:link:manage', async () => {
    await expect(
      endProductLink(buildSession('COORDENADOR'), { linkId: LINK_ID }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN', status: 403 });
    expect(harness.permissions).toEqual([]);
  });
});
