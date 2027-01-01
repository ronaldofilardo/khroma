import type { AcademySection } from '../types';

export const INTEGRADOR_LEADS_NOTIFICACOES_SECTIONS: readonly AcademySection[] = [
  {
    id: 'notificacoes',
    title: 'Central de Notificações (/painel/notificacoes)',
    blocks: [
      {
        type: 'defgrid',
        title: 'Como funciona o sino de avisos',
        items: [
          { term: 'Pendências', definition: 'Pedem uma ação sua. Só somem do número no sino depois que você resolve.' },
          { term: 'Avisos', definition: 'São recados informativos. Saem do contador ao ler e ficam guardados por 30 dias.' },
          { term: 'Botão "Atualizar"', definition: 'Verifica na hora se há novos prazos ou pendências.' },
          { term: 'Botão "Preferências"', definition: 'Permite silenciar avisos. Pendências nunca podem ser silenciadas.' },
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
        items: ['Leads são contatos de clientes interessados que chegaram para você em /painel/meus-leads.'],
      },
      {
        type: 'steps',
        items: [
          { title: 'Abra "Meus Leads" no menu', description: 'Veja data, nome, telefone, DDD (código da cidade) e situação.' },
          { title: 'Fale com o contato', description: 'Se a situação estiver como Atribuído, o atendimento já é seu.' },
          { title: 'Converta em cliente', description: 'Clique em "✓ Converter em Cliente" para criar a conta dele.' },
          { title: 'Ou descarte se não fechou', description: 'Escreva o motivo para ficar guardado no histórico.' },
        ],
      },
    ],
  },
];
