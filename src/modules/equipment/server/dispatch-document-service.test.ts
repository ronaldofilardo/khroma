import { describe, expect, it, vi } from 'vitest';
import { resolveOrCreateDispatchDocumentId } from './dispatch-document-service';

describe('dispatch-document-service', () => {
  it('retorna null quando número de NF não é informado', async () => {
    const create = vi.fn();
    const result = await resolveOrCreateDispatchDocumentId(
      { equipmentDispatchDocument: { create } as never },
      {
        documentNumber: '',
        issuerOrgId: 'org-1',
        recipientOrgId: 'org-2',
        dispatchType: 'COM_PEDIDO',
        actorId: 'user-1',
      },
    );

    expect(result).toBeNull();
    expect(create).not.toHaveBeenCalled();
  });

  it('reutiliza documento da mesma NF e destinatário sem depender de janela de 10 minutos', async () => {
    const findFirst = vi.fn().mockResolvedValue({ id: 'doc-existing', recipientOrgId: 'org-2' });
    const create = vi.fn();
    const result = await resolveOrCreateDispatchDocumentId(
      { equipmentDispatchDocument: { findFirst, create } as never },
      {
        documentNumber: 'NF-e 000456',
        issuerOrgId: 'org-1',
        recipientOrgId: 'org-2',
        dispatchType: 'COM_PEDIDO',
        actorId: 'user-1',
      },
    );

    expect(result).toBe('doc-existing');
    expect(findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { issuerOrgId: 'org-1', documentNumber: 'NF-e 000456' } }),
    );
    expect(create).not.toHaveBeenCalled();
  });

  it('rejeita reutilização da mesma NF pelo emissor para outro destinatário', async () => {
    const findFirst = vi.fn().mockResolvedValue({ id: 'doc-existing', recipientOrgId: 'org-2' });
    const create = vi.fn();

    await expect(
      resolveOrCreateDispatchDocumentId(
        { equipmentDispatchDocument: { findFirst, create } as never },
        {
          documentNumber: 'NF-e 000456',
          issuerOrgId: 'org-1',
          recipientOrgId: 'org-3',
          dispatchType: 'AVULSO',
          actorId: 'user-1',
        },
      ),
    ).rejects.toThrow('outro destinatário');
  });

  it('cria novo documento quando não há remessa recente equivalente', async () => {
    const findFirst = vi.fn().mockResolvedValue(null);
    const create = vi.fn().mockResolvedValue({ id: 'doc-new' });
    const result = await resolveOrCreateDispatchDocumentId(
      { equipmentDispatchDocument: { findFirst, create } as never },
      {
        documentNumber: 'NF-e 000789',
        issuerOrgId: 'org-1',
        recipientOrgId: 'org-2',
        dispatchType: 'AVULSO',
        actorId: 'user-1',
      },
    );

    expect(result).toBe('doc-new');
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          documentNumber: 'NF-e 000789',
          dispatchType: 'AVULSO',
        }),
      }),
    );
  });
});
