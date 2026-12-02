"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useApp } from "@/components/AppStateProvider";
import { Aviso, Botao, Cabecalho, Carregando } from "@/components/ui";
import { agruparPorCategoria, chaveItem, gerarListaCompras, listaParaTexto } from "@/lib/listaCompras";
import { NOMES_CATEGORIA, type ItemListaCompras, type Receita } from "@/lib/types";
import { formatarQuantidade } from "@/lib/unidades";

export default function ComprasPage() {
  const { carregado, cardapio, receitas, listaCompras, set, gerandoSemana, gerarReceitasDaSemana } = useApp();
  const [mostrarJaTenho, setMostrarJaTenho] = useState(false);
  const [copiado, setCopiado] = useState(false);

  const receitasDaSemana = useMemo(
    () =>
      cardapio
        .map((r) => (r.receitaId ? receitas.find((x) => x.id === r.receitaId) : undefined))
        .filter((r): r is Receita => !!r),
    [cardapio, receitas],
  );
  const itens = useMemo(() => gerarListaCompras(receitasDaSemana, listaCompras), [receitasDaSemana, listaCompras]);

  if (!carregado) return <Carregando />;

  const faltando = cardapio.length - receitasDaSemana.length;
  const visiveis = itens.filter((i) => !i.jaTenhoEmCasa);
  const jaTenho = itens.filter((i) => i.jaTenhoEmCasa);
  const marcados = visiveis.filter((i) => i.marcado).length;

  function alternar(item: ItemListaCompras, campo: "marcado" | "jaTenhoEmCasa") {
    const chave = chaveItem(item);
    set("listaCompras", (estado) => ({ ...estado, [chave]: { ...estado[chave], [campo]: !item[campo] } }));
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(listaParaTexto(itens));
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      window.prompt("Copie a lista:", listaParaTexto(itens));
    }
  }

  return (
    <>
      <Cabecalho
        titulo="Lista de compras"
        subtitulo={visiveis.length ? `${marcados}/${visiveis.length} itens no carrinho` : undefined}
        acoes={
          itens.length > 0 && (
            <>
              <Botao variante="fantasma" onClick={() => set("listaCompras", {})} title="Desmarca tudo">
                Limpar
              </Botao>
              <Botao variante="primario" onClick={copiar}>
                {copiado ? "✓ Copiado" : "📋 Copiar"}
              </Botao>
            </>
          )
        }
      />

      {cardapio.length === 0 ? (
        <Aviso>
          Gere o cardápio na aba{" "}
          <Link href="/" className="font-semibold underline">
            Semana
          </Link>{" "}
          e depois as receitas para montar a lista.
        </Aviso>
      ) : (
        faltando > 0 && (
          <div className="mb-4 space-y-2">
            <Aviso>
              {faltando} {faltando === 1 ? "refeição ainda não tem receita" : "refeições ainda não têm receita"} — os
              ingredientes delas não estão na lista.
            </Aviso>
            <Botao variante="secundario" className="w-full" disabled={gerandoSemana} onClick={gerarReceitasDaSemana}>
              {gerandoSemana ? "Gerando receitas…" : "✨ Gerar receitas que faltam"}
            </Botao>
          </div>
        )
      )}

      <div className="space-y-5">
        {agruparPorCategoria(visiveis).map(([cat, doGrupo]) => (
          <section key={cat}>
            <h2 className="mb-1.5 text-sm font-bold uppercase tracking-wide text-stone-500">{NOMES_CATEGORIA[cat]}</h2>
            <ul className="divide-y divide-stone-100 rounded-2xl border border-stone-200 bg-white">
              {doGrupo.map((item) => (
                <ItemLista key={chaveItem(item)} item={item} onAlternar={(campo) => alternar(item, campo)} />
              ))}
            </ul>
          </section>
        ))}
      </div>

      {jaTenho.length > 0 && (
        <div className="mt-6">
          <button
            type="button"
            className="text-sm font-medium text-stone-600 underline"
            onClick={() => setMostrarJaTenho((v) => !v)}
          >
            {mostrarJaTenho ? "Ocultar" : "Mostrar"} {jaTenho.length} {jaTenho.length === 1 ? "item" : "itens"} que já tenho em casa
          </button>
          {mostrarJaTenho && (
            <ul className="mt-2 divide-y divide-stone-100 rounded-2xl border border-stone-200 bg-white opacity-70">
              {jaTenho.map((item) => (
                <ItemLista key={chaveItem(item)} item={item} onAlternar={(campo) => alternar(item, campo)} />
              ))}
            </ul>
          )}
        </div>
      )}
    </>
  );
}

function ItemLista({ item, onAlternar }: { item: ItemListaCompras; onAlternar: (campo: "marcado" | "jaTenhoEmCasa") => void }) {
  return (
    <li className="flex items-center gap-3 px-3 py-2.5">
      <input
        type="checkbox"
        checked={item.marcado}
        onChange={() => onAlternar("marcado")}
        className="h-5 w-5 shrink-0 accent-orange-700"
        aria-label={`Marcar ${item.item}`}
      />
      <div className="min-w-0 flex-1">
        <p className={`text-sm font-medium ${item.marcado ? "text-stone-400 line-through" : ""}`}>
          {item.item} <span className="font-normal text-stone-500">· {formatarQuantidade(item.quantidade, item.unidade)}</span>
        </p>
        <p className="truncate text-xs text-stone-400">{item.usadoEm.join(" · ")}</p>
      </div>
      <button
        type="button"
        onClick={() => onAlternar("jaTenhoEmCasa")}
        className="shrink-0 rounded-lg px-2 py-1 text-xs text-stone-500 hover:bg-stone-100"
      >
        {item.jaTenhoEmCasa ? "Preciso" : "Já tenho"}
      </button>
    </li>
  );
}
