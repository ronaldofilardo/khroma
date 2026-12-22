import type { AcademySection } from '../types';

export const INTEGRADOR_INICIO_SECTIONS: readonly AcademySection[] = [
  {
    id: 'visao-geral',
    title: 'Primeiros passos e tela inicial (/painel)',
    blocks: [
      {
        type: 'paragraphs',
        items: [
          'No primeiro acesso, você vê a tela "Aceite os termos para continuar". Leia e aceite para abrir o painel.',
          'A tela inicial mostra 3 cartões: "Clientes ativos", "Ativos vinculados" e "Leads em aberto".',
          'Use os atalhos "Abrir clientes", "Meus leads", "+ Novo Cliente" e "+ Cadastrar Funcionário".',
        ],
      },
      {
        type: 'steps',
        items: [
          {
            title: 'Aceite os termos de uso',
            description: 'Role o texto e confirme o aceite no primeiro acesso.',
          },
          {
            title: 'Siga o guia de primeiros passos',
            description: 'Conclua Termo de Adesão, Configuração de Cobrança e 1º Cliente.',
          },
          {
            title: 'Trabalha sozinho? Marque a opção',
            description: 'Em Equipe Técnica, clique em "Eu realizo as instalações (Sem equipe adicional)".',
          },
          {
            title: 'Confira o sino de avisos no topo',
            description: 'Abra /painel/notificacoes para ver o que precisa da sua ação.',
          },
        ],
      },
      {
        type: 'defgrid',
        title: 'Como funciona a Central de Notificações (/painel/notificacoes)',
        items: [
          {
            term: 'Pendências',
            definition: 'Pedem uma ação sua. Só somem do número no sino depois que você resolve.',
          },
          {
            term: 'Avisos',
            definition: 'São recados informativos. Saem do contador ao ler e ficam guardados por 30 dias.',
          },
          {
            term: 'Botão "Atualizar"',
            definition: 'Verifica na hora se há novos prazos ou pendências.',
          },
          {
            term: 'Botão "Preferências"',
            definition: 'Permite silenciar avisos. Pendências nunca podem ser silenciadas.',
          },
        ],
      },
    ],
  },
  {
    id: 'meus-leads',
    title: 'Meus leads (contatos recebidos)',
    blocks: [
      {
        type: 'paragraphs',
        items: [
          'Leads são contatos de clientes interessados que chegaram para você em /painel/meus-leads.',
        ],
      },
      {
        type: 'steps',
        items: [
          {
            title: 'Abra "Meus Leads" no menu',
            description: 'Veja data, nome, telefone, DDD (código da cidade) e situação.',
          },
          {
            title: 'Fale com o contato',
            description: 'Se a situação estiver como Atribuído, o atendimento já é seu.',
          },
          {
            title: 'Converta em cliente',
            description: 'Clique em "✓ Converter em Cliente" para criar a conta dele.',
          },
          {
            title: 'Ou descarte se não fechou',
            description: 'Escreva o motivo para ficar guardado no histórico.',
          },
        ],
      },
    ],
  },
];
