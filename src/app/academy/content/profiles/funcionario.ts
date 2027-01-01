import type { AcademyPage } from '../types';
import { FUNCIONARIO_CAMPO_SECTIONS } from './funcionario-campo';

export const FUNCIONARIO_PAGE: AcademyPage = {
  slug: 'funcionario',
  kind: 'profile',
  title: 'Manual do Funcionário',
  description: 'Operação técnica: clientes, check-in de localização em campo e notificações, sem acesso financeiro.',
  icon: 'clipboard',
  pills: ['FUNCIONARIO', 'Operação técnica', 'Campo + Leitura'],
  summary:
    'O Funcionário apoia o integrador em campo: consulta clientes e ativos, faz check-in de localização (GPS e QR) e acompanha avisos operacionais. O perfil não tem acesso financeiro.',
  sections: [
    {
      id: 'visao-geral',
      title: 'Visão geral — painel técnico (/painel)',
      blocks: [
        {
          type: 'paragraphs',
          items: [
            'No primeiro acesso, aceite os termos vigentes na tela "Aceite os termos para continuar".',
            'No topo ficam a faixa recolhível "Entenda o fluxo completo" (com atalhos para o seu fluxo técnico), o sino de avisos operacionais (/painel/notificacoes) e o botão "Reportar erro" (envia descrição e rota sem imagem).',
            'A home mostra clientes na carteira e ativos ligados ou aguardando ativação. O perfil tem escopo de campo e leitura operacional — sem acesso a dados financeiros, leads, estoque ou gestão de equipe.',
            'Por segurança, a sessão expira após 30 min de inatividade ou 8 h contínuas de uso.',
          ],
        },
      ],
    },
    {
      id: 'consumidores',
      title: 'Clientes (/painel/consumidores)',
      blocks: [
        {
          type: 'paragraphs',
          items: [
            'Consulta das contas e ativos da carteira. Se houver caixas recebidas ainda sem vínculo, você vê o aviso "Aguardando vínculo pelo Integrador".',
          ],
        },
        {
          type: 'defgrid',
          title: 'O que observar na ficha do cliente',
          items: [
            { term: 'Ativos ligados', definition: 'Equipamentos em operação.' },
            { term: 'AGUARDANDO LOCALIZAÇÃO', definition: 'Boleto pago, esperando o check-in de GPS em campo.' },
            { term: 'DESLIGADO (não cobrado)', definition: 'Confirme com o integrador antes de religar.' },
          ],
        },
      ],
    },
    ...FUNCIONARIO_CAMPO_SECTIONS,
  ],
};
