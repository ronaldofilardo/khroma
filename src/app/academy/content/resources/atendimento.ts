import type { AcademyPage } from '../types';

export const ATENDIMENTO_PAGE: AcademyPage = {
  slug: 'atendimento',
  kind: 'resource',
  title: 'Falar com o suporte',
  description: 'Canais de atendimento, o que ter em mão antes de abrir um chamado e perguntas frequentes.',
  icon: 'help',
  sections: [
    {
      id: 'canais',
      title: 'Canais',
      blocks: [
        {
          type: 'cards',
          items: [
            { title: 'Central de Ajuda', description: 'Os manuais por perfil ficam na coluna lateral.', href: '/academy', icon: 'book' },
            { title: 'Painel de gestão', description: 'Acesse o sistema (login obrigatório).', href: '/painel', icon: 'home' },
            { title: 'E-mail do suporte', description: 'Dúvidas operacionais, financeiras e de equipamentos.', href: 'mailto:contato@khroma.com.br', icon: 'life-buoy' },
          ],
        },
      ],
    },
    {
      id: 'antes-de-abrir',
      title: 'Antes de abrir um chamado',
      blocks: [
        {
          type: 'checklist',
          title: 'Tenha em mãos',
          items: [
            'Seu perfil/papel no sistema (Suporte, Gestor, Integrador...).',
            'A tela e a aba exata onde o problema apareceu.',
            'Número de série (S/N) do equipamento, quando aplicável.',
            'Competência do fechamento (AAAA-MM) em questões financeiras.',
            'Uma descrição do que você fez antes de o erro acontecer.',
          ],
        },
        {
          type: 'callout',
          tone: 'trust',
          text: 'Assuntos financeiros e de ativação são resolvidos pelo SUPORTE global; dúvidas de carteira e leads, pelo gestor da sua região.',
        },
      ],
    },
    {
      id: 'faq',
      title: 'Perguntas frequentes',
      blocks: [
        {
          type: 'faq',
          items: [
            { question: 'Esqueci minha senha. E agora?', answer: 'Peça o reenvio na tela /entrar. Se continuar sem acesso, acione o SUPORTE informando seu e-mail e papel.' },
            { question: 'Sou ESTOQUISTA e caí na home do painel.', answer: 'O acesso do estoquista é pelo leitor de scanner (/painel/distribuicao/scanner). Sem a permissão de entrada de estoque, o sistema devolve para a home — acione o SUPORTE.' },
            { question: 'Posso alterar o integrador de um lead?', answer: 'Somente o GESTOR vincula/altera integrador. Coordenadores e integradores convertem ou descartam leads já atribuídos.' },
            { question: 'Um valor do fechamento está errado.', answer: 'Abra uma contestação na aba Financeiro. A linha fica congelada e o gestor/SUPORTE resolve dentro do SLA.' },
            { question: 'Como sei o que meu perfil pode fazer?', answer: 'Cada manual tem a seção de limites e o glossário explica os termos. Em caso de dúvida, fale com o atendimento.' },
            { question: 'Quero pedir um equipamento.', answer: 'Integradores: aba Meus Equipamentos > "+ Solicitar Equipamentos / Kit". Estoquista: conferência de entrada no scanner.' },
          ],
        },
      ],
    },
  ],
};
