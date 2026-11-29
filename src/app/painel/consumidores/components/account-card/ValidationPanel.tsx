'use client';

import type { FC } from 'react';
import type { ValidationPanelProps } from '@/app/painel/consumidores/types/account-card-props';
import { getValidationToneClasses } from '@/app/painel/consumidores/utils/validation';

export const ValidationPanel: FC<ValidationPanelProps> = ({
  message,
  tone,
  price,
}) => {
  const toneClasses = getValidationToneClasses(tone);

  return (
    <div
      className={`rounded-lg border p-3 text-xs flex items-center justify-between ${toneClasses}`}
    >
      <span className="font-medium leading-relaxed">{message}</span>
      {price && (
        <span className="font-mono font-bold text-xs shrink-0 ml-3">
          Licença: {price}
        </span>
      )}
    </div>
  );
};