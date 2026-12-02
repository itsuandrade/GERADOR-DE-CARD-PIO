"use client";

import { useApp } from "@/components/AppStateProvider";
import { Aviso, Botao, Carregando, Drawer } from "@/components/ui";
import { chaveSlot } from "@/lib/gerador";
import { NOMES_DIAS, NOMES_REFEICAO, type DiaSemana, type TipoRefeicao } from "@/lib/types";
import { formatarQuantidade } from "@/lib/unidades";
import { descreverRefeicao } from "@/lib/util";

export function ReceitaDrawer({ dia, tipo, onFechar }: { dia: DiaSemana; tipo: TipoRefeicao; onFechar: () => void }) {
  const { cardapio, proteinas, carboidratos, statusReceitas, receitaDe, obterReceita, alternarFavorita } = useApp();
  const refeicao = cardapio.find((r) => r.dia === dia && r.tipo === tipo);
  if (!refeicao) return null;

  const status = statusReceitas[chaveSlot(dia, tipo)] ?? {};
  const receita = receitaDe(refeicao);
  const { proteina, carbo } = descreverRefeicao(refeicao, proteinas, carboidratos);

  return (
    <Drawer aberto onFechar={onFechar} titulo={`${NOMES_DIAS[dia]} · ${NOMES_REFEICAO[tipo]}`}>
      <p className="mb-3 text-sm text-stone-500">
        {proteina} + {carbo}
      </p>

      {status.carregando && (
        <div>
          <p className="mb-3 text-sm text-stone-600">✨ A IA está criando a receita…</p>
          <Carregando />
        </div>
      )}

      {!status.carregando && status.erro && (
        <div className="mb-4 space-y-2">
          <Aviso tipo={status.codigoErro === "sem_chave" ? "info" : "erro"}>{status.erro}</Aviso>
          {status.codigoErro === "sem_chave" && (
            <p className="text-xs text-stone-500">
              Crie a chave gratuita em aistudio.google.com/apikey, coloque em <code>.env.local</code> como{" "}
              <code>GEMINI_API_KEY=…</code> e reinicie o servidor. O resto do app funciona normalmente sem ela.
            </p>
          )}
        </div>
      )}

      {!status.carregando && !receita && (
        <Botao variante="primario" className="w-full" onClick={() => obterReceita(refeicao)}>
          ✨ Gerar receita com IA
        </Botao>
      )}

      {!status.carregando && receita && (
        <div className="space-y-5">
          <div>
            <h3 className="text-xl font-bold leading-tight">{receita.titulo}</h3>
            <div className="mt-2 flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-stone-100 px-2.5 py-1">⏱ {receita.tempoPreparoMin} min</span>
              <span className="rounded-full bg-stone-100 px-2.5 py-1">
                🍽 {receita.porcoes} {receita.porcoes === 1 ? "porção" : "porções"}
              </span>
              {receita.tempoMaxMin && (
                <span className="rounded-full bg-orange-50 px-2.5 py-1 text-orange-800">limite: {receita.tempoMaxMin} min</span>
              )}
            </div>
          </div>

          <section>
            <h4 className="mb-2 font-semibold">Ingredientes</h4>
            <ul className="space-y-1 text-sm">
              {receita.ingredientes.map((i, idx) => (
                <li key={idx} className="flex justify-between gap-3 border-b border-stone-100 pb-1">
                  <span>{i.item}</span>
                  <span className="shrink-0 text-stone-500">{formatarQuantidade(i.quantidade, i.unidade)}</span>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h4 className="mb-2 font-semibold">Modo de preparo</h4>
            <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed">
              {receita.passos.map((p, idx) => (
                <li key={idx}>{p}</li>
              ))}
            </ol>
          </section>

          {receita.dica && <Aviso>💡 {receita.dica}</Aviso>}

          <div className="flex gap-2">
            <Botao className="flex-1" onClick={() => alternarFavorita(receita.id)}>
              {receita.favorita ? "★ Favorita" : "☆ Favoritar"}
            </Botao>
            <Botao className="flex-1" onClick={() => obterReceita(refeicao, { outra: true })}>
              🔄 Outra receita
            </Botao>
          </div>
        </div>
      )}
    </Drawer>
  );
}
