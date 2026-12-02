import type { Carboidrato, Proteina, Receita, Refeicao } from "./types";

/** "Patinho moído" → "patinho-moido" */
export function slugify(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function novoId(prefixo = ""): string {
  const aleatorio =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return prefixo ? `${prefixo}-${aleatorio}` : aleatorio;
}

/** Ex: "patinho-moido:almondega|macarrao:molho-vermelho" */
export function chaveCombinacao(
  proteina: Pick<Proteina, "nome">,
  preparo: string | undefined,
  carbo: Pick<Carboidrato, "nome">,
  variacao: string | undefined,
): string {
  return `${slugify(proteina.nome)}:${slugify(preparo ?? "")}|${slugify(carbo.nome)}:${slugify(variacao ?? "")}`;
}

/** Busca no cache a receita mais recente para a mesma combinação, tempo e porções. */
export function buscarReceitaEmCache(
  receitas: Receita[],
  chave: string,
  tempoMaxMin: number | undefined,
  porcoes: number,
): Receita | undefined {
  for (let i = receitas.length - 1; i >= 0; i--) {
    const r = receitas[i];
    if (r.chaveCombinacao === chave && r.tempoMaxMin === tempoMaxMin && r.porcoes === porcoes) return r;
  }
  return undefined;
}

export function descreverRefeicao(
  r: Refeicao,
  proteinas: Proteina[],
  carboidratos: Carboidrato[],
): { proteina: string; carbo: string } {
  const p = proteinas.find((x) => x.id === r.proteinaId);
  const c = carboidratos.find((x) => x.id === r.carboidratoId);
  return {
    proteina: `${p?.nome ?? "Proteína removida"}${r.preparoProteina ? ` (${r.preparoProteina})` : ""}`,
    carbo: `${c?.nome ?? "Carbo removido"}${r.variacaoCarbo ? ` (${r.variacaoCarbo})` : ""}`,
  };
}

/** Executa tarefas com limite de concorrência. */
export async function emParalelo<T>(tarefas: (() => Promise<T>)[], limite: number): Promise<PromiseSettledResult<T>[]> {
  const resultados: PromiseSettledResult<T>[] = new Array(tarefas.length);
  let proxima = 0;
  async function trabalhador() {
    while (proxima < tarefas.length) {
      const i = proxima++;
      try {
        resultados[i] = { status: "fulfilled", value: await tarefas[i]() };
      } catch (reason) {
        resultados[i] = { status: "rejected", reason };
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(limite, tarefas.length) }, trabalhador));
  return resultados;
}
