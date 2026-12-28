import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { KhromaBrandMark } from '@/design-system/primitives/khroma-brand-mark';
import { ThemeToggle } from '@/design-system/theme/theme-toggle';
import { LoginForm } from '@/app/entrar/login-form';

export const metadata = { title: 'Entrar' };
export const dynamic = 'force-dynamic';

const SYMBOL_PETAL =
  'M 75 60 A 28 28 0 0 0 97.7 86.4 A 24 24 0 0 1 60 106 A 28 28 0 0 1 68.6 72.3 A 15 15 0 0 0 75 60 Z';
const ANGLES = [0, 60, 120, 180, 240, 300] as const;

/**
 * Tela de entrada (R-12, R-13 A11y) com assinatura visual oficial KHROMA.
 * Formulário declarativo; a identidade é resolvida no servidor pela Server Action.
 */
export default function LoginPage() {
  return (
    <main className="grid min-h-dvh grid-cols-1 bg-[var(--surface-canvas)] lg:grid-cols-2">
      <section
        aria-hidden="true"
        className="relative hidden flex-col justify-between overflow-hidden p-12 text-[var(--accent-brand-contrast)] lg:flex"
        style={{ backgroundImage: 'var(--brand-gradient-purple)' }}
      >
        <KhromaBrandMark size="md" className="relative z-10 text-[var(--accent-brand-contrast)]" />

        <svg
          viewBox="0 0 120 120"
          fill="none"
          stroke="currentColor"
          strokeWidth={0.9}
          className="pointer-events-none absolute -right-24 -bottom-24 h-[28rem] w-[28rem] text-[var(--accent-brand-contrast)] opacity-25"
        >
          <circle cx="60" cy="60" r="9.5" />
          <circle cx="60" cy="60" r="12.5" />
          {ANGLES.map((angle) => (
            <path key={angle} d={SYMBOL_PETAL} transform={`rotate(${angle} 60 60)`} />
          ))}
        </svg>

        <div className="relative z-10 max-w-md">
          <p className="text-3xl font-bold leading-tight">
            Tecnologia que traduz complexidade em rotina.
          </p>
          <p className="mt-3 text-sm text-[var(--accent-brand-contrast)]/85">
            Gestão de licenciamento, equipamentos e operação comercial em um só painel.
          </p>
        </div>
      </section>

      <section className="relative flex items-center justify-center p-6 sm:p-10 lg:p-12">
        <div className="absolute right-4 top-4">
          <ThemeToggle />
        </div>
        <div className="w-full max-w-md rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-6 sm:p-8">
          <KhromaBrandMark size="md" className="mb-6 lg:hidden" />

          <Heading as="h1" variant="h1">
            Entrar
          </Heading>
          <Text tone="secondary" className="mt-1 mb-6">
            Acesso restrito às organizações cadastradas.
          </Text>

          <LoginForm />
        </div>
      </section>
    </main>
  );
}
