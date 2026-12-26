'use client';

import { useCallback, useState } from 'react';
import { loadConsolidatedOverviewAction } from '@/modules/equipment/server/consolidated-overview-action';
import type { ConsolidatedOverviewPayloadDto } from '@/modules/equipment/server/consolidated-overview-types';

export function useConsolidatedTab(initialData: ConsolidatedOverviewPayloadDto | null = null) {
  const [dataPayload, setDataPayload] = useState<ConsolidatedOverviewPayloadDto | null>(initialData);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadConsolidated = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    const result = await loadConsolidatedOverviewAction();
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
