/**
 * Normalização e conversão de unidades para somar ingredientes na lista de compras.
 * Massa é convertida para gramas, volume para mililitros; o resto só é somado
 * se a unidade normalizada for idêntica.
 */

export type Dimensao = "massa" | "volume" | "outra";

type InfoUnidade = { base: string; fator: number; dimensao: Dimensao };

const ALIASES: Record<string, InfoUnidade> = {
  g: { base: "g", fator: 1, dimensao: "massa" },
  grama: { base: "g", fator: 1, dimensao: "massa" },
  gramas: { base: "g", fator: 1, dimensao: "massa" },
  kg: { base: "g", fator: 1000, dimensao: "massa" },
  quilo: { base: "g", fator: 1000, dimensao: "massa" },
  quilos: { base: "g", fator: 1000, dimensao: "massa" },
  ml: { base: "ml", fator: 1, dimensao: "volume" },
  mililitro: { base: "ml", fator: 1, dimensao: "volume" },
  mililitros: { base: "ml", fator: 1, dimensao: "volume" },
  l: { base: "ml", fator: 1000, dimensao: "volume" },
  litro: { base: "ml", fator: 1000, dimensao: "volume" },
  litros: { base: "ml", fator: 1000, dimensao: "volume" },
  un: { base: "un", fator: 1, dimensao: "outra" },
  und: { base: "un", fator: 1, dimensao: "outra" },
  unidade: { base: "un", fator: 1, dimensao: "outra" },
  unidades: { base: "un", fator: 1, dimensao: "outra" },
};

/** Normaliza o texto da unidade (minúsculas, sem espaços extras, sem ponto final). */
export function normalizarTextoUnidade(unidade: string): string {
  return unidade.trim().toLowerCase().replace(/\.$/, "").replace(/\s+/g, " ");
}

export function infoUnidade(unidade: string): InfoUnidade {
  const u = normalizarTextoUnidade(unidade);
  return ALIASES[u] ?? { base: u, fator: 1, dimensao: "outra" };
}

/** Converte para a unidade base (g, ml ou a própria unidade normalizada). */
export function paraBase(quantidade: number, unidade: string): { quantidade: number; unidade: string } {
  const info = infoUnidade(unidade);
  return { quantidade: quantidade * info.fator, unidade: info.base };
}

/** Arredonda para no máximo 2 casas, evitando lixo de ponto flutuante. */
export function arredondar(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Converte da base para uma unidade legível: 1500 g → 1,5 kg; 1200 ml → 1,2 l. */
export function paraExibicao(quantidade: number, unidadeBase: string): { quantidade: number; unidade: string } {
  if (unidadeBase === "g" && quantidade >= 1000) return { quantidade: arredondar(quantidade / 1000), unidade: "kg" };
  if (unidadeBase === "ml" && quantidade >= 1000) return { quantidade: arredondar(quantidade / 1000), unidade: "l" };
  return { quantidade: arredondar(quantidade), unidade: unidadeBase };
}

export function formatarQuantidade(quantidade: number | null, unidade: string): string {
  if (quantidade === null) return unidade || "a gosto";
  const n = quantidade.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
  return unidade ? `${n} ${unidade}` : n;
}
