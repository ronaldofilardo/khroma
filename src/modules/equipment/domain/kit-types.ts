import type { DetectedReceiptLink } from '@/modules/contracts/domain/receipt-link';

export type KitNextConsumerTarget = {
  readonly accountId: string;
  readonly accountName: string;
  readonly productId: string;
  readonly serialNumber: string;
};

export type KitActionState = {
  readonly ok: boolean;
  readonly message: string;
  readonly links?: readonly DetectedReceiptLink[];
  readonly nextConsumer?: KitNextConsumerTarget | null;
};

export const initialKitActionState: KitActionState = {
  ok: false,
  message: '',
};
