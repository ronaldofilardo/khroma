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
import { useAddAccountServices } from './useAddAccountServices';

export {
  useCreateContractItem,
  useUpdateContractItem,
  useDeleteContractItem,
  useDueDay,
  useRequestNonKhromaEquipment,
  useAddAccountServices,
};

export function useAssetActions() {
  const createContractItem = useCreateContractItem();
  const updateContractItem = useUpdateContractItem();
  const deleteContractItem = useDeleteContractItem();
  const requestNonKhromaEquipment = useRequestNonKhromaEquipment();
  const addAccountServices = useAddAccountServices();
  const dueDay = useDueDay();

  return {
    createContractItem,
    updateContractItem,
    deleteContractItem,
    requestNonKhromaEquipment,
    addAccountServices,
    dueDay,
  };
}
