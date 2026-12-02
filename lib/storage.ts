/**
 * Persistência no localStorage. Toda leitura/escrita passa por aqui, para que
 * trocar por um banco (Supabase) depois seja uma mudança só neste arquivo.
 */
import { z } from "zod";
import {
  carboidratoSchema,
  configuracoesSchema,
  estadoListaComprasSchema,
  proteinaSchema,
  receitaSchema,
  refeicaoSchema,
} from "./schemas";
import { CARBOIDRATOS_INICIAIS, CONFIG_INICIAL, PROTEINAS_INICIAIS } from "./seeds";
import type { Carboidrato, Configuracoes, EstadoListaCompras, Proteina, Receita, Refeicao } from "./types";

const PREFIXO = "cardapio:v1:";

export type EstadoApp = {
  proteinas: Proteina[];
  carboidratos: Carboidrato[];
  config: Configuracoes;
  cardapio: Refeicao[];
  receitas: Receita[];
  listaCompras: EstadoListaCompras;
};

export const ESTADO_INICIAL: EstadoApp = {
  proteinas: PROTEINAS_INICIAIS,
  carboidratos: CARBOIDRATOS_INICIAIS,
  config: CONFIG_INICIAL,
  cardapio: [],
  receitas: [],
  listaCompras: {},
};

const SCHEMAS: { [K in keyof EstadoApp]: z.ZodType<EstadoApp[K]> } = {
  proteinas: z.array(proteinaSchema),
  carboidratos: z.array(carboidratoSchema),
  config: configuracoesSchema,
  cardapio: z.array(refeicaoSchema),
  receitas: z.array(receitaSchema),
  listaCompras: estadoListaComprasSchema,
};

function disponivel(): boolean {
  return typeof window !== "undefined" && !!window.localStorage;
}

function ler<K extends keyof EstadoApp>(chave: K): EstadoApp[K] {
  if (!disponivel()) return ESTADO_INICIAL[chave];
  try {
    const bruto = window.localStorage.getItem(PREFIXO + chave);
    if (bruto === null) return ESTADO_INICIAL[chave];
    const parsed = SCHEMAS[chave].safeParse(JSON.parse(bruto));
    return parsed.success ? parsed.data : ESTADO_INICIAL[chave];
  } catch {
    return ESTADO_INICIAL[chave];
  }
}

export function carregarEstado(): EstadoApp {
  return {
    proteinas: ler("proteinas"),
    carboidratos: ler("carboidratos"),
    config: ler("config"),
    cardapio: ler("cardapio"),
    receitas: ler("receitas"),
    listaCompras: ler("listaCompras"),
  };
}

export function salvar<K extends keyof EstadoApp>(chave: K, valor: EstadoApp[K]): void {
  if (!disponivel()) return;
  try {
    window.localStorage.setItem(PREFIXO + chave, JSON.stringify(valor));
  } catch {
    // Quota cheia ou modo privado: segue sem persistir.
  }
}

export function salvarEstado(estado: EstadoApp): void {
  (Object.keys(SCHEMAS) as (keyof EstadoApp)[]).forEach((k) => salvar(k, estado[k] as never));
}
