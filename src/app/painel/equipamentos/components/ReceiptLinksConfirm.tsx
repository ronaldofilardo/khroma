'use client';

import { useEffect, useState } from 'react';
import type { DetectedReceiptLink } from '@/modules/contracts/domain/receipt-link';
import { ReceiptLinksModal } from './ReceiptLinksModal';

/** Abre o modal de confirmação de vínculos quando o recebimento detecta seriais. */
export function ReceiptLinksConfirm({
  links,
  onSuccess,
}: {
  readonly links: readonly DetectedReceiptLink[];
  readonly onSuccess?: () => void;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(links.length > 0);
  }, [links]);

  if (!open || links.length === 0) return null;
  const linksKey = links.map((entry) => entry.serialNumber).join(',');

  return (
    <ReceiptLinksModal
      key={linksKey}
      links={links}
      isOpen={open}
      onClose={() => setOpen(false)}
      onSuccess={onSuccess}
    />
  );
}
