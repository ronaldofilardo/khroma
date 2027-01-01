import type { AcademyPage } from '../types';

export const ATENDIMENTO_PAGE: AcademyPage = {
  slug: 'atendimento',
  kind: 'resource',
  title: 'Falar com o suporte',
  description: 'Canais de atendimento, o que ter em mão antes de abrir chamado e dúvidas frequentes.',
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
            { title: 'Reportar erro (no painel)', description: 'Botão "Reportar erro" no topo de qualquer tela (sem imagem, gera protocolo).', href: '/painel', icon: 'life-buoy' },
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
            'Seu perfil no sistema (Suporte, Gestor, Integrador...).',
            'O nome da tela e da aba onde o problema apareceu.',
            'Número de série (S/N) do aparelho, se for sobre equipamento.',
            'Mês do fechamento (AAAA-MM) em dúvidas financeiras.',
            'O que você clicou antes do erro aparecer (ou o protocolo do botão "Reportar erro").',
          ],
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
            { question: 'Esqueci minha senha. E agora?', answer: 'Fale com o SUPORTE para solicitar a redefinição do seu acesso.' },
            { question: 'Apareceu "Aceite os termos para continuar".', answer: 'Todos os perfis com login (exceto Estoquista) precisam aceitar os termos vigentes para abrir o painel.' },
            { question: 'Como conectar minha conta Asaas?', answer: 'Integrador: vá em Financeiro > "Cobranças aos Meus Clientes" e cole sua chave no card "Sua conta Asaas (recebimento direto)". Se não aparecer, peça ao Gestor para habilitar.' },
            { question: 'Estou no subsolo ou sem internet para fazer check-in GPS.', answer: 'Em subsolo, marque "Ambiente interno" e leia o QR Code. Sem sinal GPS, marque "Sem sinal GPS" e justifique. Sem internet, o sistema salva e você clica em "Sincronizar agora" depois — não clique em "Sair" antes.' },
            { question: 'Por que não consigo adicionar serviço no totem ou painel?', answer: 'Serviços extras só entram em câmeras. A licença CRM e a Personalização de APP ficam no nível da conta do cliente.' },
            { question: 'Quem pode trocar o integrador ou converter um lead?', answer: 'Trocar o integrador é ação do Gestor. Converter ou descartar exige permissão específica (Gestor ou Integrador); o Coordenador faz leitura e triagem.' },
            { question: 'Onde vejo avisos e pendências do meu perfil?', answer: 'Clique no sino no topo da tela para abrir a Central de Notificações (/painel/notificacoes). O perfil Estoquista não usa essa central.' },
            { question: 'Um valor do fechamento está errado.', answer: 'Abra uma contestação na aba Financeiro. A linha fica congelada até a análise do Gestor ou SUPORTE.' },
            { question: 'Como enviar a NF de repasse (Gestor)?', answer: 'Em Extrato B2B & Repasse (/painel/extrato), preencha Período (AAAA-MM), Nº da NF e Valor na seção "Notas Fiscais de Repasse" e acompanhe a validação.' },
            { question: 'Por que o Gestor não vê valores cobrados dos clientes finais ou só lê Distribuição?', answer: 'Por privacidade B2B, o Gestor acompanha apenas indicadores B2B (sem preços cobrados ao cliente final). Gestores não-distribuidores têm acesso somente leitura em /painel/distribuicao.' },
            { question: 'Por que fui desconectado do painel?', answer: 'Por segurança, a sessão expira após 30 minutos de inatividade ou 8 horas contínuas de uso. Basta entrar novamente.' },
          ],
        },
      ],
    },
  ],
};
