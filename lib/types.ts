export const DIAS = ["seg", "ter", "qua", "qui", "sex", "sab", "dom"] as const;
export type DiaSemana = (typeof DIAS)[number];

export const TIPOS_REFEICAO = ["almoco", "jantar"] as const;
export type TipoRefeicao = (typeof TIPOS_REFEICAO)[number];

export type Preparo = {
  nome: string; // "almôndega", "grelhado"
  carbosSugeridos?: string[]; // ids de carboidratos; se definido, o gerador prioriza esses
  rapido?: boolean; // bom para dias com pouco tempo
};

export type Proteina = {
  id: string;
  nome: string;
  preparos: Preparo[];
  ativa: boolean;
};

export type Carboidrato = {
  id: string;
  nome: string;
  variacoes: string[];
  ativo: boolean;
};

export type Refeicao = {
  dia: DiaSemana;
  tipo: TipoRefeicao;
  proteinaId: string;
  preparoProteina?: string;
  carboidratoId: string;
  variacaoCarbo?: string;
  travada: boolean;
  receitaId?: string;
};

export const CATEGORIAS = [
  "carnes",
  "hortifruti",
  "laticinios",
  "mercearia",
  "temperos",
  "congelados",
  "outros",
] as const;
export type CategoriaMercado = (typeof CATEGORIAS)[number];

export type Ingrediente = {
  item: string;
  quantidade: number | null;
  unidade: string;
  categoria: CategoriaMercado;
};

export type Receita = {
  id: string;
  chaveCombinacao: string;
  tempoMaxMin?: number; // tempo máximo usado na geração (parte da chave de cache)
  titulo: string;
  tempoPreparoMin: number;
  porcoes: number;
  ingredientes: Ingrediente[];
  passos: string[];
  dica?: string;
  favorita: boolean;
};

export type DiaConfig = {
  cozinhar: boolean;
  refeicoes: TipoRefeicao[];
  tempoMaxMin?: number;
  observacao?: string;
};

export type Configuracoes = {
  dias: Record<DiaSemana, DiaConfig>;
  porcoes: number;
  restricoesGerais: string;
};

export type ItemListaCompras = {
  item: string;
  quantidade: number | null;
  unidade: string;
  categoria: CategoriaMercado;
  usadoEm: string[];
  marcado: boolean;
  jaTenhoEmCasa: boolean;
};

/** Estado do checklist da lista de compras, indexado pela chave do item. */
export type EstadoListaCompras = Record<string, { marcado?: boolean; jaTenhoEmCasa?: boolean }>;

export const NOMES_DIAS: Record<DiaSemana, string> = {
  seg: "Segunda",
  ter: "Terça",
  qua: "Quarta",
  qui: "Quinta",
  sex: "Sexta",
  sab: "Sábado",
  dom: "Domingo",
};

export const NOMES_REFEICAO: Record<TipoRefeicao, string> = {
  almoco: "Almoço",
  jantar: "Jantar",
};

export const NOMES_CATEGORIA: Record<CategoriaMercado, string> = {
  carnes: "Carnes",
  hortifruti: "Hortifrúti",
  laticinios: "Laticínios",
  mercearia: "Mercearia",
  temperos: "Temperos",
  congelados: "Congelados",
  outros: "Outros",
};
