import type { StockSemanticTone } from '@/modules/equipment/domain/stock-tracking-stage-types';

export type StockBadgeTone = 'neutral' | 'notice' | 'warning' | 'success' | 'danger';

const BADGE_TONE_BY_SEMANTIC: Record<StockSemanticTone, StockBadgeTone> = {
  neutral: 'neutral',
  ['info']: 'notice',
  active: 'success',
  pending: 'warning',
  danger: 'danger',
};

export function toStockBadgeTone(tone: StockSemanticTone): StockBadgeTone {
  return BADGE_TONE_BY_SEMANTIC[tone];
}
