import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { Stack } from '@/design-system/primitives/stack';
import { LoginForm } from '@/app/entrar/login-form';

export const metadata = { title: 'Entrar' };

/**
 * Tela de entrada (R-12, R-13 A11y).
 * Formulário declarativo; a identidade é resolvida no servidor pela Server Action.
 */
export default function LoginPage() {
  return (
    <Stack as="main" gap="lg" className="mx-auto max-w-md p-[var(--space-12)]">
      <Heading as="h1" variant="h1">
        Entrar
      </Heading>
      <Text tone="secondary">Acesso restrito às organizações cadastradas.</Text>

      <LoginForm />
    </Stack>
  );
}
