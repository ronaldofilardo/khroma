import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { Stack } from '@/design-system/primitives/stack';
import { LegalDraftNotice } from '@/design-system/legal-draft-notice';

export const metadata = { title: 'Política de Privacidade' };

/** Rascunho (CF-01, CF-05). Revisão jurídica obrigatória antes de produção. */
export default function PrivacyPage() {
  return (
    <Stack as="main" gap="lg" className="mx-auto max-w-3xl p-[var(--space-12)]">
      <Heading as="h1" variant="h1">
        Política de Privacidade
      </Heading>
      <LegalDraftNotice />

      <Heading as="h2" variant="h3">
        1. Quais dados tratamos
      </Heading>
      <Text tone="secondary">
        Tratamos dados de identificação, contato e documentos fiscais de organizações parceiras e
        consumidoras, além de credenciais de acesso dos usuários do sistema. A finalidade e o prazo
        de cada campo estão declarados no glossário de dados do projeto.
      </Text>

      <Heading as="h2" variant="h3">
        2. Para que tratamos
      </Heading>
      <Text tone="secondary">
        Identificar as partes do contrato, emitir cobranças, operar o licenciamento de serviços,
        prevenir fraude e cumprir obrigação legal e regulatória.
      </Text>

      <Heading as="h2" variant="h3">
        3. Com quem compartilhamos
      </Heading>
      <Text tone="secondary">
        Com o operador de pagamentos responsável pela emissão e liquidação das cobranças, com o
        provedor de hospedagem da aplicação e com autoridades quando houver requisição legal.
      </Text>

      <Heading as="h2" variant="h3">
        4. Por quanto tempo guardamos
      </Heading>
      <Text tone="secondary">
        Registros fiscais e financeiros são mantidos por cinco anos após o último lançamento.
        Credenciais e sessões duram enquanto a conta existir. Dados de tentativa de acesso são
        mantidos por noventa dias.
      </Text>

      <Heading as="h2" variant="h3">
        5. Direitos do titular
      </Heading>
      <Text tone="secondary">
        O titular pode solicitar confirmação de tratamento, acesso, correção, portabilidade e
        anonimização dos seus dados pelo canal do encarregado de dados indicado neste site.
      </Text>

      <Heading as="h2" variant="h3">
        6. Segurança
      </Heading>
      <Text tone="secondary">
        Aplicamos controle de acesso por permissão, isolamento por organização no banco de dados,
        criptografia de campos sensíveis em repouso, registro de auditoria das ações críticas e
        bloqueio de tentativas repetidas de acesso.
      </Text>
    </Stack>
  );
}
