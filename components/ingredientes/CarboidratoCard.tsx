"use client";

import { BotaoIcone, classeCampo, Interruptor } from "@/components/ui";
import type { Carboidrato } from "@/lib/types";
import { NovoTexto } from "./NovoTexto";

export function CarboidratoCard({
  carboidrato,
  onChange,
  onRemover,
}: {
  carboidrato: Carboidrato;
  onChange: (c: Carboidrato) => void;
  onRemover: () => void;
}) {
  return (
    <article className={`rounded-2xl border border-stone-200 bg-white p-4 ${carboidrato.ativo ? "" : "opacity-60"}`}>
      <div className="flex items-center gap-2">
        <input
          className={`${classeCampo} font-semibold`}
          value={carboidrato.nome}
          onChange={(e) => onChange({ ...carboidrato, nome: e.target.value })}
          aria-label="Nome do carboidrato"
        />
        <Interruptor rotulo="Ativo nesta semana" ligado={carboidrato.ativo} onChange={(v) => onChange({ ...carboidrato, ativo: v })} />
        <BotaoIcone
          rotulo="Remover carboidrato"
          onClick={() => window.confirm(`Remover "${carboidrato.nome}"?`) && onRemover()}
        >
          🗑️
        </BotaoIcone>
      </div>

      <h4 className="mt-3 mb-1 text-sm font-semibold text-stone-700">Variações</h4>
      <ul className="flex flex-wrap gap-1.5">
        {carboidrato.variacoes.map((v, idx) => (
          <li key={idx} className="flex items-center gap-1 rounded-full bg-stone-100 py-0.5 pr-1 pl-1">
            <input
              className="w-auto rounded-full bg-transparent px-2 py-0.5 text-sm outline-none focus:bg-white focus:ring-1 focus:ring-orange-300"
              style={{ width: `${Math.max(v.length, 4) + 2}ch` }}
              value={v}
              onChange={(e) =>
                onChange({ ...carboidrato, variacoes: carboidrato.variacoes.map((x, i) => (i === idx ? e.target.value : x)) })
              }
              aria-label="Nome da variação"
            />
            <button
              type="button"
              aria-label={`Remover ${v}`}
              className="flex h-5 w-5 items-center justify-center rounded-full text-xs text-stone-500 hover:bg-stone-200"
              onClick={() => onChange({ ...carboidrato, variacoes: carboidrato.variacoes.filter((_, i) => i !== idx) })}
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-2">
        <NovoTexto
          placeholder="Nova variação (ex.: alho e óleo)"
          onAdicionar={(nome) => onChange({ ...carboidrato, variacoes: [...carboidrato.variacoes, nome] })}
        />
      </div>
    </article>
  );
}
