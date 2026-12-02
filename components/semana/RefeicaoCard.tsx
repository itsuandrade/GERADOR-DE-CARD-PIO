"use client";

import { useApp } from "@/components/AppStateProvider";
import { BotaoIcone } from "@/components/ui";
import { chaveSlot } from "@/lib/gerador";
import { NOMES_REFEICAO, type Refeicao } from "@/lib/types";
import { descreverRefeicao } from "@/lib/util";

export function RefeicaoCard({
  refeicao,
  onVerReceita,
  onEditar,
}: {
  refeicao: Refeicao;
  onVerReceita: () => void;
  onEditar: () => void;
}) {
  const { proteinas, carboidratos, statusReceitas, receitaDe, atualizarRefeicao, sortear } = useApp();
  const { proteina, carbo } = descreverRefeicao(refeicao, proteinas, carboidratos);
  const status = statusReceitas[chaveSlot(refeicao.dia, refeicao.tipo)] ?? {};
  const receita = receitaDe(refeicao);

  return (
    <article
      className={`rounded-2xl border bg-white p-3 shadow-sm ${refeicao.travada ? "border-orange-300 ring-1 ring-orange-200" : "border-stone-200"}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">{NOMES_REFEICAO[refeicao.tipo]}</p>
          <p className="mt-0.5 font-semibold leading-snug">🍖 {proteina}</p>
          <p className="text-sm leading-snug text-stone-600">🍚 {carbo}</p>
        </div>
        <div className="flex shrink-0">
          <BotaoIcone
            rotulo={refeicao.travada ? "Destravar refeição" : "Travar refeição"}
            onClick={() => atualizarRefeicao(refeicao.dia, refeicao.tipo, { travada: !refeicao.travada })}
            className={refeicao.travada ? "bg-orange-50" : ""}
          >
            {refeicao.travada ? "🔒" : "🔓"}
          </BotaoIcone>
          <BotaoIcone
            rotulo="Sortear de novo"
            disabled={refeicao.travada}
            onClick={() => sortear(refeicao.dia, refeicao.tipo)}
          >
            🎲
          </BotaoIcone>
          <BotaoIcone rotulo="Editar refeição" onClick={onEditar}>
            ✏️
          </BotaoIcone>
        </div>
      </div>

      <div className="mt-2 border-t border-stone-100 pt-2">
        {status.carregando ? (
          <div className="flex items-center gap-2 text-sm text-stone-500" aria-busy="true">
            <span className="h-3 w-3 animate-spin rounded-full border-2 border-orange-600 border-t-transparent" />
            Gerando receita…
          </div>
        ) : (
          <button
            type="button"
            onClick={onVerReceita}
            className="w-full truncate text-left text-sm font-medium text-orange-700 hover:underline"
          >
            {receita ? `📖 ${receita.titulo}${receita.favorita ? " ★" : ""}` : "✨ Gerar receita"}
          </button>
        )}
        {status.erro && !status.carregando && <p className="mt-1 text-xs text-red-700">{status.erro}</p>}
      </div>
    </article>
  );
}
