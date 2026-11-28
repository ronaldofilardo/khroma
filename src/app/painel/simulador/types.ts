import type { SimulatedSignalResult } from '@/modules/equipment/server/signal-simulator-service';

export type SimulatorFormState = {
  readonly ok: boolean;
  readonly message: string;
  readonly result?: SimulatedSignalResult;
};

export const initialSimulatorState: SimulatorFormState = {
  ok: false,
  message: '',
};
