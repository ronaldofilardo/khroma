'use client';

import { createContext, useContext } from 'react';

export type OpenCheckinOptions = {
  readonly assetIds?: readonly string[];
  readonly kind?: 'REGISTER' | 'VALIDATE';
};

export type AccountLocationContextValue = {
  readonly canCheckin: boolean;
  readonly openCheckin: (options?: OpenCheckinOptions) => void;
  readonly lastNotice: string | null;
  readonly setLastNotice: (message: string | null) => void;
};

export const AccountLocationContext = createContext<AccountLocationContextValue | null>(null);

export function useAccountLocation(): AccountLocationContextValue | null {
  return useContext(AccountLocationContext);
}
