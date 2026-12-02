"use client";

import { useState } from "react";
import { BotaoIcone, classeCampo, Interruptor } from "@/components/ui";
import type { Carboidrato, Preparo, Proteina } from "@/lib/types";
import { NovoTexto } from "./NovoTexto";

export function ProteinaCard({
  proteina,
  carboidratos,
  onChange,
  onRemover,
}: {
  proteina: Proteina;
  carboidratos: Carboidrato[];
  onChange: (p: Proteina) => void;
  onRemover: () => void;
}) {
  const atualizarPreparo = (idx: number, mudancas: Partial<Preparo>) =>
    onChange({ ...proteina, preparos: proteina.preparos.map((p, i) => (i === idx ? { ...p, ...mudancas } : p)) });

  return (
    <article className={`rounded-2xl border border-stone-200 bg-white p-4 ${proteina.ativa ? "" : "opacity-60"}`}>
      <div className="flex items-center gap-2">
        <input
          className={`${classeCampo} font-semibold`}
          value={proteina.nome}
          onChange={(e) => onChange({ ...proteina, nome: e.target.value })}
          aria-label="Nome da proteína"
        />
        <Interruptor rotulo="Ativa nesta semana" ligado={proteina.ativa} onChange={(v) => onChange({ ...proteina, ativa: v })} />
        <BotaoIcone
          rotulo="Remover proteína"
          onClick={() => window.confirm(`Remover "${proteina.nome}"?`) && onRemover()}
        >
          🗑️
        </BotaoIcone>
      </div>
      <p className="mt-1 text-xs text-stone-500">{proteina.ativa ? "Entra no sorteio desta semana" : "Fora do sorteio desta semana"}</p>

      <h4 className="mt-3 mb-1 text-sm font-semibold text-stone-700">Preparos</h4>
      <ul className="space-y-1.5">
        {proteina.preparos.map((preparo, idx) => (
          <PreparoItem
            key={idx}
            preparo={preparo}
            carboidratos={carboidratos}
            onChange={(m) => atualizarPreparo(idx, m)}
            onRemover={() => onChange({ ...proteina, preparos: proteina.preparos.filter((_, i) => i !== idx) })}
          />
        ))}
      </ul>
      <div className="mt-2">
        <NovoTexto
          placeholder="Novo preparo (ex.: strogonoff)"
          onAdicionar={(nome) => onChange({ ...proteina, preparos: [...proteina.preparos, { nome }] })}
        />
      </div>
    </article>
  );
}

function PreparoItem({
  preparo,
  carboidratos,
  onChange,
  onRemover,
}: {
  preparo: Preparo;
  carboidratos: Carboidrato[];
  onChange: (m: Partial<Preparo>) => void;
  onRemover: () => void;
}) {
  const [aberto, setAberto] = useState(false);
  const sugeridos = preparo.carbosSugeridos ?? [];

  function alternarSugerido(id: string) {
    const novos = sugeridos.includes(id) ? sugeridos.filter((x) => x !== id) : [...sugeridos, id];
    onChange({ carbosSugeridos: novos.length ? novos : undefined });
  }

  const nomesSugeridos = carboidratos.filter((c) => sugeridos.includes(c.id)).map((c) => c.nome);

  return (
    <li className="rounded-lg bg-stone-50 px-2 py-1.5">
      <div className="flex items-center gap-1">
        <input
          className="min-w-0 flex-1 rounded bg-transparent px-1 py-1 text-sm outline-none focus:bg-white focus:ring-1 focus:ring-orange-300"
          value={preparo.nome}
          onChange={(e) => onChange({ nome: e.target.value })}
          aria-label="Nome do preparo"
        />
        <button
          type="button"
          onClick={() => onChange({ rapido: !preparo.rapido })}
          aria-pressed={!!preparo.rapido}
          title="Preparo rápido (preferido em dias de plantão)"
          className={`rounded-full px-2 py-0.5 text-xs ${preparo.rapido ? "bg-amber-100 text-amber-800" : "text-stone-400 opacity-50 grayscale"}`}
        >
          ⚡ rápido
        </button>
        <BotaoIcone rotulo="Carboidratos sugeridos" onClick={() => setAberto((v) => !v)} className="h-7 w-7 text-sm">
          🍚
        </BotaoIcone>
        <BotaoIcone rotulo="Remover preparo" onClick={onRemover} className="h-7 w-7 text-sm">
          ✕
        </BotaoIcone>
      </div>
      {nomesSugeridos.length > 0 && !aberto && (
        <p className="px-1 text-xs text-stone-500">Combina com: {nomesSugeridos.join(", ")}</p>
      )}
      {aberto && (
        <div className="mt-1 px-1 pb-1">
          <p className="mb-1 text-xs text-stone-500">Combina melhor com (o gerador prioriza estes):</p>
          <div className="flex flex-wrap gap-1.5">
            {carboidratos.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={sugeridos.includes(c.id)}
                onClick={() => alternarSugerido(c.id)}
                className={`rounded-full border px-2.5 py-0.5 text-xs ${
                  sugeridos.includes(c.id) ? "border-orange-600 bg-orange-50 text-orange-800" : "border-stone-300 text-stone-500"
                }`}
              >
                {c.nome}
              </button>
            ))}
          </div>
        </div>
      )}
    </li>
  );
}
