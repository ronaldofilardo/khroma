'use client';

import { useEffect, useState } from 'react';
import type { DetectedReceiptLink } from '@/modules/contracts/domain/receipt-link';
import { ReceiptLinksModal } from './ReceiptLinksModal';

/** Abre o modal de confirmação de vínculos quando o recebimento detecta seriais. */
export function ReceiptLinksConfirm({ links }: { readonly links: readonly DetectedReceiptLink[] }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(links.length > 0);
  }, [links]);

  return <ReceiptLinksModal links={links} isOpen={open} onClose={() => setOpen(false)} />;
}
