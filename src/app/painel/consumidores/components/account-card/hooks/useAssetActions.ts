'use client';

import {
  useCreateContractItem,
  useUpdateContractItem,
  useDeleteContractItem,
} from './useAssetMutationActions';
import {
  useDueDay,
  useRequestNonKhromaEquipment,
} from './useAssetSecondaryActions';

export {
  useCreateContractItem,
  useUpdateContractItem,
  useDeleteContractItem,
  useDueDay,
  useRequestNonKhromaEquipment,
};

export function useAssetActions() {
  const createContractItem = useCreateContractItem();
  const updateContractItem = useUpdateContractItem();
  const deleteContractItem = useDeleteContractItem();
  const requestNonKhromaEquipment = useRequestNonKhromaEquipment();
  const dueDay = useDueDay();

  return {
    createContractItem,
    updateContractItem,
    deleteContractItem,
    requestNonKhromaEquipment,
    dueDay,
  };
}
