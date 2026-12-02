import { z } from "zod";
import { CATEGORIAS, DIAS, TIPOS_REFEICAO } from "./types";

export const diaSchema = z.enum(DIAS);
export const tipoRefeicaoSchema = z.enum(TIPOS_REFEICAO);
export const categoriaSchema = z.enum(CATEGORIAS);

// Nomes sem min(1): um campo apagado durante a edição não pode invalidar o cadastro salvo.
export const preparoSchema = z.object({
  nome: z.string(),
  carbosSugeridos: z.array(z.string()).optional(),
  rapido: z.boolean().optional(),
});

export const proteinaSchema = z.object({
  id: z.string().min(1),
  nome: z.string(),
  preparos: z.array(preparoSchema),
  ativa: z.boolean(),
});

export const carboidratoSchema = z.object({
  id: z.string().min(1),
  nome: z.string(),
  variacoes: z.array(z.string()),
  ativo: z.boolean(),
});

export const refeicaoSchema = z.object({
  dia: diaSchema,
  tipo: tipoRefeicaoSchema,
  proteinaId: z.string(),
  preparoProteina: z.string().optional(),
  carboidratoId: z.string(),
  variacaoCarbo: z.string().optional(),
  travada: z.boolean(),
  receitaId: z.string().optional(),
});

export const ingredienteSchema = z.object({
  item: z.string().min(1),
  quantidade: z.number().nonnegative().nullable(),
  unidade: z.string(),
  categoria: categoriaSchema,
});

export const receitaSchema = z.object({
  id: z.string(),
  chaveCombinacao: z.string(),
  tempoMaxMin: z.number().optional(),
  titulo: z.string().min(1),
  tempoPreparoMin: z.number().positive(),
  porcoes: z.number().positive(),
  ingredientes: z.array(ingredienteSchema).min(1),
  passos: z.array(z.string().min(1)).min(1),
  dica: z.string().optional(),
  favorita: z.boolean(),
});

export const diaConfigSchema = z.object({
  cozinhar: z.boolean(),
  refeicoes: z.array(tipoRefeicaoSchema),
  tempoMaxMin: z.number().positive().optional(),
  observacao: z.string().optional(),
});

export const configuracoesSchema = z.object({
  dias: z.object({
    seg: diaConfigSchema,
    ter: diaConfigSchema,
    qua: diaConfigSchema,
    qui: diaConfigSchema,
    sex: diaConfigSchema,
    sab: diaConfigSchema,
    dom: diaConfigSchema,
  }),
  porcoes: z.number().int().positive(),
  restricoesGerais: z.string(),
});

export const estadoListaComprasSchema = z.record(
  z.string(),
  z.object({ marcado: z.boolean().optional(), jaTenhoEmCasa: z.boolean().optional() }),
);

/** Corpo da requisição para POST /api/receita. */
export const pedidoReceitaSchema = z.object({
  proteina: z.string().min(1),
  preparo: z.string().optional(),
  carboidrato: z.string().min(1),
  variacao: z.string().optional(),
  porcoes: z.number().int().positive().max(20),
  tempoMaxMin: z.number().int().positive().max(300).optional(),
  observacaoDia: z.string().max(300).optional(),
  restricoesGerais: z.string().max(500).optional(),
  evitarReceitas: z.array(z.string().max(200)).max(20).optional(),
});
export type PedidoReceita = z.infer<typeof pedidoReceitaSchema>;

/**
 * Formato que a IA devolve (structured output). Sem restrições numéricas aqui
 * porque o schema é enviado à API; a validação estrita vem em `receitaIAValidaSchema`.
 */
export const receitaIASchema = z.object({
  titulo: z.string(),
  tempoPreparoMin: z.number(),
  porcoes: z.number(),
  ingredientes: z.array(
    z.object({
      item: z.string(),
      quantidade: z.number().nullable(),
      unidade: z.string(),
      categoria: categoriaSchema,
    }),
  ),
  passos: z.array(z.string()),
  dica: z.string(),
});
export type ReceitaIA = z.infer<typeof receitaIASchema>;

export const receitaIAValidaSchema = receitaIASchema.extend({
  titulo: z.string().min(1),
  tempoPreparoMin: z.number().positive(),
  porcoes: z.number().positive(),
  ingredientes: z.array(ingredienteSchema).min(1),
  passos: z.array(z.string().min(1)).min(1),
});
