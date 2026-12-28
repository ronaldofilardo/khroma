'use client';

import './globals.css';
import Link from 'next/link';

type GlobalErrorProps = {
  readonly error: Error & { digest?: string };
  readonly reset: () => void;
};

/**
 * Error Boundary raiz (Next.js App Router).
 * Captura falhas que atingem o próprio `RootLayout`, sem vazar detalhes internos.
 */
export default function GlobalError({ error, reset }: GlobalErrorProps) {
  return (
    <html lang="pt-BR">
      <body className="flex min-h-dvh items-center justify-center bg-[var(--surface-canvas)] p-6 text-[var(--text-primary)]">
        <main className="w-full max-w-md rounded-lg border border-[var(--border-default)] bg-[var(--surface-card)] p-6">
          <h1 className="text-xl font-semibold">Erro inesperado no sistema</h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Não foi possível carregar a aplicação. Tente novamente ou informe o código abaixo ao
            suporte.
          </p>
          {error.digest !== undefined && (
            <p className="mt-3 text-xs text-[var(--text-muted)]">Código: {error.digest}</p>
          )}
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={reset}
              className="rounded-md bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-[var(--color-primary-contrast)] transition-colors hover:bg-[var(--color-primary-hover)]"
            >
              Tentar novamente
            </button>
            <Link
              href="/"
              className="rounded-md border border-[var(--border-strong)] px-4 py-2 text-sm font-medium transition-colors hover:bg-[var(--surface-subtle)]"
            >
              Voltar ao início
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
