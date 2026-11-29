export enum UserRole {
  SUPERADMIN = 'SUPERADMIN',
  ADMIN = 'ADMIN',
  PARTICIPANTE = 'PARTICIPANTE',
}

export enum TenantStatus {
  ATIVO = 'ATIVO',
  SUSPENSO = 'SUSPENSO',
  INATIVO = 'INATIVO',
}

export const TENANT_STATUS_LABELS: Record<TenantStatus, string> = {
  [TenantStatus.ATIVO]: 'Ativo',
  [TenantStatus.SUSPENSO]: 'Suspenso',
  [TenantStatus.INATIVO]: 'Inativo',
};

export enum RifaStatus {
  ATIVA = 'ATIVA',
  FINALIZADA = 'FINALIZADA',
  CANCELADA = 'CANCELADA',
}

export enum BilheteStatus {
  DISPONIVEL = 'DISPONIVEL',
  RESERVADO = 'RESERVADO',
  PAGO = 'PAGO',
  CANCELADO = 'CANCELADO',
}

export enum PixKeyType {
  CPF = 'CPF',
  CNPJ = 'CNPJ',
  EMAIL = 'EMAIL',
  TELEFONE = 'TELEFONE',
  ALEATORIA = 'ALEATORIA',
}

export enum AuditAction {
  LOGIN = 'LOGIN',
  LOGOUT = 'LOGOUT',
  CRIACAO = 'CRIACAO',
  EDICAO = 'EDICAO',
  EXCLUSAO_LOGICA = 'EXCLUSAO_LOGICA',
  RESERVA_BILHETE = 'RESERVA_BILHETE',
  UPLOAD_COMPROVANTE = 'UPLOAD_COMPROVANTE',
  APROVACAO_COMPROVANTE = 'APROVACAO_COMPROVANTE',
  REJEICAO_COMPROVANTE = 'REJEICAO_COMPROVANTE',
  SORTEIO_PREMIO = 'SORTEIO_PREMIO',
  IMPORTACAO_EXCEL = 'IMPORTACAO_EXCEL',
  ALTERACAO_PERFIL = 'ALTERACAO_PERFIL',
  SUSPENSAO_TENANT = 'SUSPENSAO_TENANT',
  INATIVACAO_TENANT = 'INATIVACAO_TENANT',
  REATIVACAO_TENANT = 'REATIVACAO_TENANT',
}

export enum ThemeMode {
  LIGHT = 'light',
  DARK = 'dark',
}

// Opções de quantidade de nomes/números permitidas na criação de rifas
export enum TicketQuantityOption {
  QTY_100 = 100,
  QTY_200 = 200,
  QTY_300 = 300,
  QTY_400 = 400,
  QTY_500 = 500,
}

// Tipo de bilhete: Nomes temáticos ou Números sequenciais
export enum TicketType {
  NOMES = 'NOMES',
  NUMEROS = 'NUMEROS',
}

// Temas pré-definidos de nomes para rifas
export enum NamingTheme {
  PESSOAS = 'PESSOAS',
  CIDADES_BRASIL = 'CIDADES_BRASIL',
  CARROS = 'CARROS',
  CIDADES_DIFERENTES_BRASIL = 'CIDADES_DIFERENTES_BRASIL',
  ANIMAIS = 'ANIMAIS',
  PASSAROS = 'PASSAROS',
  POVOS_INDIGENAS = 'POVOS_INDIGENAS',
}

export const NAMING_THEME_LABELS: Record<NamingTheme, string> = {
  [NamingTheme.PESSOAS]: 'Nomes de pessoas',
  [NamingTheme.CIDADES_BRASIL]: 'Nomes de Cidade do Brasil',
  [NamingTheme.CARROS]: 'Nomes de carros',
  [NamingTheme.CIDADES_DIFERENTES_BRASIL]: 'Nomes diferentes de cidades do Brasil',
  [NamingTheme.ANIMAIS]: 'Nomes de animais',
  [NamingTheme.PASSAROS]: 'Nomes de pássaros',
  [NamingTheme.POVOS_INDIGENAS]: 'Nomes povos indígenas brasileiros',
};

export const TICKET_QUANTITY_OPTIONS = [
  TicketQuantityOption.QTY_100,
  TicketQuantityOption.QTY_200,
  TicketQuantityOption.QTY_300,
  TicketQuantityOption.QTY_400,
  TicketQuantityOption.QTY_500,
];
