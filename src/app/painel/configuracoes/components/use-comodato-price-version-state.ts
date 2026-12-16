'use client';

import { useMemo, useState } from 'react';
import type { ParticipationDto, ProductDto } from '@/app/painel/configuracoes/dto';
import { sanitizeDecimalInput } from './use-product-create-state';
import {
  buildInitialComodatoRows,
  sumProductFixedRepasses,
  toNullableComodatoNumber,
  type ComodatoDraftRow,
} from './comodato-version-draft';

export type { ComodatoDraftRow };

export function useComodatoPriceVersionState(
  products: readonly ProductDto[],
  participations: readonly ParticipationDto[],
) {
  const [rows, setRows] = useState<Record<string, ComodatoDraftRow>>(() =>
    buildInitialComodatoRows(products),
  );
  const [query, setQuery] = useState('');
  const initialRows = useMemo(() => buildInitialComodatoRows(products), [products]);

  const fixedRepassesByProduct = useMemo(() => {
    const map = new Map<string, number>();
    for (const prod of products) {
      map.set(prod.id, sumProductFixedRepasses(participations, prod.id));
    }
    return map;
  }, [products, participations]);

  const updateCell = (
    productId: string,
    field: 'price24' | 'price36' | 'price48',
    rawValue: string,
  ) => {
    const cleaned = sanitizeDecimalInput(rawValue);
    setRows((prev) => ({
      ...prev,
      [productId]: {
        ...(prev[productId] ?? { productId, price24: '', price36: '', price48: '' }),
        [field]: cleaned,
      },
    }));
  };

  const isRowChanged = (productId: string): boolean => {
    const current = rows[productId];
    const base = initialRows[productId];
    if (!current || !base) return false;
    return (
      current.price24 !== base.price24 ||
      current.price36 !== base.price36 ||
      current.price48 !== base.price48
    );
  };

  const changedCount = products.filter((prod) => isRowChanged(prod.id)).length;

  const filteredProducts = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return products;
    return products.filter(
      (prod) =>
        prod.code.toLowerCase().includes(normalized) ||
        prod.name.toLowerCase().includes(normalized),
    );
  }, [products, query]);

  const entriesJson = useMemo(
    () =>
      JSON.stringify(
        products.map((prod) => {
          const row = rows[prod.id];
          return {
            productId: prod.id,
            price24: toNullableComodatoNumber(row?.price24 ?? ''),
            price36: toNullableComodatoNumber(row?.price36 ?? ''),
            price48: toNullableComodatoNumber(row?.price48 ?? ''),
          };
        }),
      ),
    [products, rows],
  );

  return {
    rows,
    query,
    setQuery,
    filteredProducts,
    fixedRepassesByProduct,
    changedCount,
    entriesJson,
    updateCell,
    isRowChanged,
  };
}
