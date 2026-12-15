'use client';

/** Exibe erros de validação de lista de itens ou serviços compartilhados do kit. */
export function KitFieldErrors({
  fieldErrors,
}: {
  readonly fieldErrors?: Readonly<Record<string, readonly string[] | undefined>>;
}) {
  const messages = [fieldErrors?.items?.[0], fieldErrors?.serviceIds?.[0]].filter(Boolean);
  if (messages.length === 0) return null;

  return (
    <>
      {messages.map((msg) => (
        <p key={msg} className="text-xs text-[var(--status-danger-text)]">
          {msg}
        </p>
      ))}
    </>
  );
}
