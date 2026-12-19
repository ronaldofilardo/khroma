export interface LegalSection {
  readonly heading: string;
  readonly body: string;
}

export const TERMS_SECTIONS: readonly LegalSection[] = [
  {
    heading: '1. Objeto e arquitetura modular',
    body: 'A plataforma KHROMA CRM organiza o licenciamento de serviços, a gestão de carteiras comerciais e a cobrança das organizações consumidoras, sobre software desenvolvido e licenciado pela BE SMART LTDA (Omni Sistemas, CNPJ 55.405.487/0001-84). Estes Termos Gerais complementam-se pelo Anexo específico do perfil do usuário e pelos contratos empresariais aplicáveis.',
  },
  {
    heading: '2. Perfis de acesso',
    body: 'O sistema opera com seis perfis técnicos validados no servidor: Suporte (Política Interna), Gestor, Coordenador, Integrador, Funcionário e Estoquista. O perfil Estoquista é excluído do fluxo de aceite eletrônico por não acessar dados pessoais de consumidores finais, sendo regido pelo vínculo com seu empregador.',
  },
  {
    heading: '3. Direitos de Uso',
    body: 'O Direito de Uso é individual e 1:1 por pessoa física, vinculado a um item de licença com quantidade contratada. O saldo disponível corresponde à diferença entre o contratado e o ativo.',
  },
  {
    heading: '4. Cobrança e ausência de split',
    body: 'A cobrança opera pelos canais OWN ou ASAAS, definidos por integrador. Não há split automático de pagamentos (D-12): a taxa operacional incide exclusivamente sobre liquidações no canal Asaas, sendo paga pelo consumidor final e informada previamente. Licenciamento SaaS e integração Omni são pagos pela KHROMA à BE SMART LTDA via Nota Fiscal.',
  },
  {
    heading: '5. Comodato de equipamentos',
    body: 'Os equipamentos vinculados aos serviços são tratados nas minutas como comodato gratuito acessório (CC art. 579). Como o sistema atual possui cobrança destacada (ComodatoCharge), esse ponto permanece sinalizado para alinhamento jurídico e tributário antes da promoção para VIGENTE.',
  },
  {
    heading: '6. Proteção de dados, conduta e foro',
    body: 'O Integrador é o único controlador dos dados do consumidor final; a KHROMA é operadora; a BE SMART LTDA (Omni Sistemas) é suboperadora técnica; e o Gestor é suboperador vinculado por autorização expressa do Controlador, com registro de leitura sensível em AuditLog. É vedado inserir imagem, vídeo, áudio, biometria ou dados de saúde em campos livres ou anexos. Foro B2B: mediação prévia ou comarca de Curitiba/PR, preservado o domicílio do consumidor no CDC.',
  },
] as const;
