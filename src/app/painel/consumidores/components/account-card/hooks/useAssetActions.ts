'use client';

import {
  useCreateContractItem,
  useUpdateContractItem,
  useDeleteContractItem,
} from './useAssetMutationActions';
import { useRequestNonKhromaEquipment } from './useAssetSecondaryActions';
import { useAddAccountServices } from './useAddAccountServices';

export {
  useCreateContractItem,
  useUpdateContractItem,
  useDeleteContractItem,
  useRequestNonKhromaEquipment,
  useAddAccountServices,
};

export function useAssetActions() {
  const createContractItem = useCreateContractItem();
  const updateContractItem = useUpdateContractItem();
  const deleteContractItem = useDeleteContractItem();
  const requestNonKhromaEquipment = useRequestNonKhromaEquipment();
  const addAccountServices = useAddAccountServices();

  return {
    createContractItem,
    updateContractItem,
    deleteContractItem,
    requestNonKhromaEquipment,
    addAccountServices,
  };
}
