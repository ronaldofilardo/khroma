'use client';

import { useCallback, useState } from 'react';
import { loadDistributorConsolidatedAction } from '@/modules/equipment/server/distributor-consolidated-action';
import type { DistributorConsolidatedPayloadDto } from '@/modules/equipment/server/partner-consolidated-types';

export function useDistributorConsolidatedTab(
  initialData: DistributorConsolidatedPayloadDto | null = null,
) {
  const [dataPayload, setDataPayload] = useState<DistributorConsolidatedPayloadDto | null>(initialData);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadConsolidated = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    const result = await loadDistributorConsolidatedAction();
    setIsLoading(false);
    if (result.ok) {
      setDataPayload(result.data);
      return;
    }
    setErrorMessage(result.message);
  }, []);

  const invalidateConsolidated = useCallback(() => {
    setDataPayload(null);
  }, []);

  return {
    consolidated: dataPayload,
    isLoadingConsolidated: isLoading,
    consolidatedError: errorMessage,
    loadConsolidated,
    invalidateConsolidated,
  };
}
