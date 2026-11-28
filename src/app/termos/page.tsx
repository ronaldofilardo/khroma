import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { Stack } from '@/design-system/primitives/stack';
import { LegalDraftNotice } from '@/design-system/legal-draft-notice';

export const metadata = { title: 'Termos de Uso' };

/** Rascunho (CF-01). Revisão jurídica obrigatória antes de produção. */
export default function TermsPage() {
  return (
    <Stack as="main" gap="lg" className="mx-auto max-w-3xl p-[var(--space-12)]">
      <Heading as="h1" variant="h1">
        Termos de Uso
      </Heading>
      <LegalDraftNotice />

      <Heading as="h2" variant="h3">
        1. Objeto
      </Heading>
      <Text tone="secondary">
        A plataforma KHROMA CRM organiza o licenciamento de serviços, a gestão de carteiras
        comerciais e a cobrança das organizações consumidoras.
      </Text>

      <Heading as="h2" variant="h3">
        2. Perfis de acesso
      </Heading>
      <Text tone="secondary">
        O acesso ocorre por cinco perfis: Suporte, Gestor, Coordenador, Integrador e Funcionário.
        Cada perfil opera somente as permissões que lhe forem concedidas, sempre validadas no
        servidor.
      </Text>

      <Heading as="h2" variant="h3">
        3. Direitos de Uso
      </Heading>
      <Text tone="secondary">
        O Direito de Uso é individual por pessoa física, vinculado a um item de licença com
        quantidade contratada. O saldo disponível é sempre a diferença entre o contratado e o ativo.
      </Text>

      <Heading as="h2" variant="h3">
        4. Cobrança
      </Heading>
      <Text tone="secondary">
        As cobranças são emitidas por operador de pagamentos autorizado. A taxa operacional incide
        apenas sobre o pagamento do consumidor final liquidado pelo gateway, em valor fixo por
        transação.
      </Text>

      <Heading as="h2" variant="h3">
        5. Conduta
      </Heading>
      <Text tone="secondary">
        É vedado tentar acessar dados de outra organização, compartilhar credenciais ou usar o
        sistema para finalidade diversa da contratada.
      </Text>
    </Stack>
  );
}
