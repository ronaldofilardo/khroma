'use client';

import { useState } from 'react';
import { Button } from '@/design-system/primitives/button';
import type { ConsumerAccountEditDto } from '@/app/painel/consumidores/consumer-edit-dto';
import { ConsumerEditModal } from './consumer-edit-modal';

export function ConsumerEditButton({
  account,
}: {
  readonly account: ConsumerAccountEditDto;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button type="button" size="sm" variant="outline" onClick={() => setOpen(true)}>
        Editar dados
      </Button>
      <ConsumerEditModal isOpen={open} onClose={() => setOpen(false)} account={account} />
    </>
  );
}
