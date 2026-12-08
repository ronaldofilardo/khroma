export type KitActionState = {
  readonly ok: boolean;
  readonly message: string;
};

export const initialKitActionState: KitActionState = {
  ok: false,
  message: '',
};
