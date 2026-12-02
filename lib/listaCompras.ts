import {
  CATEGORIAS,
  NOMES_CATEGORIA,
  type CategoriaMercado,
  type EstadoListaCompras,
  type ItemListaCompras,
  type Receita,
} from "./types";
import { formatarQuantidade, normalizarTextoUnidade, paraBase, paraExibicao } from "./unidades";

/** Normaliza o nome do item para agrupar ("Cebola " e "cebola" viram o mesmo). */
export function normalizarItem(item: string): string {
  return item.trim().toLowerCase().replace(/\s+/g, " ");
}

/** Chave estável de um item da lista (usada para guardar marcado/já tenho). */
export function chaveItem(item: Pick<ItemListaCompras, "item" | "unidade" | "quantidade">): string {
  const base = item.quantidade === null ? "sem-qtd" : paraBase(1, item.unidade).unidade;
  return `${normalizarItem(item.item)}|${base}`;
}

type Acumulador = {
  item: string;
  quantidadeBase: number | null;
  unidadeBase: string;
  categoria: CategoriaMercado;
  usadoEm: string[];
};

/**
 * Consolida os ingredientes das receitas da semana numa lista de compras.
 * Recebe uma receita por refeição (se a mesma receita aparece em duas refeições,
 * passe-a duas vezes — as quantidades somam).
 */
export function gerarListaCompras(receitas: Receita[], estado: EstadoListaCompras = {}): ItemListaCompras[] {
  const grupos = new Map<string, Acumulador>();

  for (const receita of receitas) {
    for (const ing of receita.ingredientes) {
      const nome = normalizarItem(ing.item);
      if (!nome) continue;

      let chave: string;
      let quantidadeBase: number | null;
      let unidadeBase: string;
      if (ing.quantidade === null) {
        chave = `${nome}|sem-qtd`;
        quantidadeBase = null;
        unidadeBase = normalizarTextoUnidade(ing.unidade) || "a gosto";
      } else {
        const base = paraBase(ing.quantidade, ing.unidade);
        chave = `${nome}|${base.unidade}`;
        quantidadeBase = base.quantidade;
        unidadeBase = base.unidade;
      }

      const existente = grupos.get(chave);
      if (existente) {
        if (existente.quantidadeBase !== null && quantidadeBase !== null) {
          existente.quantidadeBase += quantidadeBase;
        }
        if (!existente.usadoEm.includes(receita.titulo)) existente.usadoEm.push(receita.titulo);
      } else {
        grupos.set(chave, {
          item: nome,
          quantidadeBase,
          unidadeBase,
          categoria: ing.categoria,
          usadoEm: [receita.titulo],
        });
      }
    }
  }

  const itens: ItemListaCompras[] = [];
  for (const [chave, g] of grupos) {
    const exib =
      g.quantidadeBase === null ? { quantidade: null, unidade: g.unidadeBase } : paraExibicao(g.quantidadeBase, g.unidadeBase);
    const st = estado[chave] ?? {};
    itens.push({
      item: g.item,
      quantidade: exib.quantidade,
      unidade: exib.unidade,
      categoria: g.categoria,
      usadoEm: g.usadoEm,
      marcado: !!st.marcado,
      jaTenhoEmCasa: !!st.jaTenhoEmCasa,
    });
  }

  const ordemCategoria = (c: CategoriaMercado) => CATEGORIAS.indexOf(c);
  return itens.sort(
    (a, b) => ordemCategoria(a.categoria) - ordemCategoria(b.categoria) || a.item.localeCompare(b.item, "pt-BR"),
  );
}

export function agruparPorCategoria(itens: ItemListaCompras[]): [CategoriaMercado, ItemListaCompras[]][] {
  const grupos: [CategoriaMercado, ItemListaCompras[]][] = [];
  for (const cat of CATEGORIAS) {
    const doGrupo = itens.filter((i) => i.categoria === cat);
    if (doGrupo.length > 0) grupos.push([cat, doGrupo]);
  }
  return grupos;
}

/** Texto para colar no WhatsApp/Notas. Itens "já tenho em casa" ficam de fora. */
export function listaParaTexto(itens: ItemListaCompras[]): string {
  const visiveis = itens.filter((i) => !i.jaTenhoEmCasa);
  if (visiveis.length === 0) return "Lista de compras vazia.";
  const linhas: string[] = ["🛒 *Lista de compras da semana*"];
  for (const [cat, doGrupo] of agruparPorCategoria(visiveis)) {
    linhas.push("", `*${NOMES_CATEGORIA[cat]}*`);
    for (const i of doGrupo) {
      const marca = i.marcado ? "✅" : "▫️";
      linhas.push(`${marca} ${i.item} — ${formatarQuantidade(i.quantidade, i.unidade)}`);
    }
  }
  return linhas.join("\n");
}
