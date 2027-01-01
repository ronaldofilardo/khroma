import type { AcademyPage } from '../types';

export const COORDENADOR_PAGE: AcademyPage = {
  slug: 'coordenador',
  kind: 'profile',
  title: 'Manual do Coordenador',
  description: 'Triagem e acompanhamento de leads da região, aceite de termos e notificações.',
  icon: 'users',
  pills: ['COORDENADOR', 'Triagem de leads', 'Acompanhamento regional'],
  summary:
    'O Coordenador apoia a ponta comercial da região: acompanha e faz triagem dos leads regionais e consulta a Central de Notificações — sem acesso a financeiro, estoque ou configurações.',
  sections: [
    {
      id: 'visao-geral',
      title: 'Visão geral — triagem de leads regionais (/painel)',
      blocks: [
        {
          type: 'paragraphs',
          items: [
            'No primeiro acesso, leia e aceite os termos vigentes na tela "Aceite os termos para continuar".',
            'A home mostra cards de Leads na região, Em aberto e Convertidos, com a faixa recolhível "Entenda o fluxo completo" (com alternador "Meu fluxo" / "Fluxo do integrador" para consulta somente leitura).',
            'No topo ficam o sino da Central de Notificações (/painel/notificacoes) e o botão "Reportar erro" (envia descrição e rota sem imagem, gerando protocolo para o suporte).',
          ],
        },
      ],
    },
    {
      id: 'meus-leads',
      title: 'Leads da região (/painel/meus-leads)',
      blocks: [
        {
          type: 'paragraphs',
          items: [
            'Lista os leads da região com data, nome, contato, DDD, origem, status e observações.',
          ],
        },
        {
          type: 'steps',
          items: [
            { title: 'Acompanhe os contatos novos e atribuídos', description: 'Use a fila para fazer a triagem e organizar o atendimento da região.' },
            { title: 'Sinalize quando estiver pronto para avançar', description: 'A conversão em cliente, o descarte e a troca do integrador exigem permissão específica — acione o Gestor ou o Integrador responsável.' },
          ],
        },
        {
          type: 'callout',
          tone: 'warn',
          text: 'O perfil Coordenador tem permissão de leitura e triagem dos leads da região. Se precisar converter, descartar ou trocar o integrador, fale com o Gestor.',
        },
      ],
    },
    {
      id: 'limites',
      title: 'O que este perfil não acessa',
      blocks: [
        {
          type: 'defgrid',
          items: [
            { term: 'Escopo regional (somente leitura)', definition: 'Acesso restrito a leads, eventos, rotas DDD, organizações/usuários da carteira, documentos legais e notificações próprias — sem escritas de Gestor.' },
            { term: 'Financeiro', definition: 'Extrato, faturamento e apuração ficam com GESTOR ou SUPORTE.' },
            { term: 'Estoque', definition: 'Distribuição e pedidos de equipamento não aparecem no seu menu.' },
            { term: 'Equipe e Configurações', definition: 'Gestão de equipe, produtos, preços e prazos ficam fora do seu perfil.' },
            { term: 'Sessão', definition: 'Por segurança, o sistema desconecta após 30 min de inatividade ou 8 h contínuas de uso.' },
          ],
        },
      ],
    },
  ],
};
