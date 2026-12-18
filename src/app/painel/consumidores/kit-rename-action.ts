'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { renameEquipmentKit } from '@/modules/contracts/server/equipment-kit-rename-service';

export async function renameEquipmentKitAction(_prevState: FormState, formData: FormData): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    const updated = await renameEquipmentKit(session, {
      kitId: String(formData.get('kitId') ?? '').trim(),
      name: String(formData.get('name') ?? '').trim(),
    });
    revalidatePath('/painel', 'layout');
    revalidatePath('/painel/consumidores');
    return successFormState(`Kit renomeado para "${updated.name}".`);
  } catch (error) {
    return failureFormState(error, formData);
  }
}
