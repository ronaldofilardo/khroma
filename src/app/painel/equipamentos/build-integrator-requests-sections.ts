import {
  countIntegratorRequestsByStatus,
  matchesIntegratorRequestFilters,
  partitionIntegratorRequests,
  type IntegratorPurposeFilter,
  type IntegratorStatusFilter,
} from '@/modules/equipment/domain/integrator-request-filter-rules';
import { matchesEquipmentRequestSearch } from '@/modules/equipment/domain/request-search-rules';
import { groupIntegratorRequests } from './group-integrator-requests';
import type { EquipmentRequestDto } from './types';

export function buildIntegratorRequestSections(
  requests: readonly EquipmentRequestDto[],
  searchQuery: string,
  statusFilter: IntegratorStatusFilter,
  purposeFilter: IntegratorPurposeFilter,
  highlightedRequestCode: string | null,
) {
  const counts = countIntegratorRequestsByStatus(requests);
  const filteredRequests = requests.filter(
    (req) => matchesEquipmentRequestSearch(req, searchQuery) && matchesIntegratorRequestFilters(req, statusFilter, purposeFilter),
  );
  const { open, history } = partitionIntegratorRequests(filteredRequests);
  const shouldAutoExpandHistory = Boolean(
    (highlightedRequestCode && history.some((req) => req.requestCode === highlightedRequestCode)) ||
      searchQuery.trim().length > 0 ||
      statusFilter === 'released' ||
      statusFilter === 'closed',
  );

  return {
    counts,
    filteredCount: filteredRequests.length,
    openCount: open.length,
    historyCount: history.length,
    openGroups: groupIntegratorRequests(open),
    historyGroups: groupIntegratorRequests(history),
    shouldAutoExpandHistory,
  };
}
