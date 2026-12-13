'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { translateErrorMessage } from '@/lib/error-translator';
import { applyReceiptLinks } from './receipt-link-apply-service';

type ReceiptLinkActionState = { readonly ok: boolean; readonly message: string };

function parseSerials(raw: FormDataEntryValue | null): string[] {
  return typeof raw === 'string' ? raw.split(',').map((serial) => serial.trim()).filter(Boolean) : [];
}

export async function applyReceiptLinksAction(
  _prevState: ReceiptLinkActionState,
  formData: FormData,
): Promise<ReceiptLinkActionState> {
  try {
    const session = await authenticateRequest();
    const serialNumbers = parseSerials(formData.get('serialNumbers'));
    if (serialNumbers.length === 0) {
      return { ok: false, message: 'Nenhum equipamento informado.' };
    }
    const result = await applyReceiptLinks(session, serialNumbers);
    revalidatePath('/painel', 'layout');
    revalidatePath('/painel/equipamentos');
    revalidatePath('/painel/consumidores');
    const skippedNote = result.skipped > 0 ? ` ${result.skipped} ficou pendente para vínculo manual.` : '';
    return { ok: true, message: `${result.linked} S/N vinculado(s) automaticamente.${skippedNote}` };
  } catch (error) {
    return { ok: false, message: translateErrorMessage(error) };
  }
}
