"use client";

import { useState } from "react";
import { useApp } from "@/components/AppStateProvider";
import { EditarRefeicao } from "@/components/semana/EditarRefeicao";
import { ReceitaDrawer } from "@/components/semana/ReceitaDrawer";
import { RefeicaoCard } from "@/components/semana/RefeicaoCard";
import { Aviso, Botao, Cabecalho, Carregando } from "@/components/ui";
import { DIAS, NOMES_DIAS, type DiaSemana, type TipoRefeicao } from "@/lib/types";

type Selecao = { dia: DiaSemana; tipo: TipoRefeicao };

export default function SemanaPage() {
  const app = useApp();
  const { carregado, cardapio, config, receitas, statusReceitas, gerandoSemana } = app;
  const [receitaAberta, setReceitaAberta] = useState<Selecao | null>(null);
  const [editando, setEditando] = useState<Selecao | null>(null);

  if (!carregado) return <Carregando />;

  const semReceita = cardapio.filter((r) => !r.receitaId || !receitas.some((x) => x.id === r.receitaId)).length;
  const erroChave = Object.values(statusReceitas).find((s) => s.codigoErro === "sem_chave" || s.codigoErro === "chave_invalida");
  const refeicaoEditando = editando && cardapio.find((r) => r.dia === editando.dia && r.tipo === editando.tipo);

  return (
    <>
      <Cabecalho
        titulo="Cardápio da semana"
        subtitulo={cardapio.length ? `${cardapio.length} refeições · ${config.porcoes} porções cada` : undefined}
        acoes={
          cardapio.length > 0 && (
            <Botao onClick={app.gerarNovoCardapio} title="Mantém as refeições travadas">
              🎲 Regerar
            </Botao>
          )
        }
      />

      {cardapio.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-6 text-center">
          <p className="text-4xl">🍽️</p>
          <p className="mt-2 font-semibold">Nenhum cardápio ainda</p>
          <p className="mt-1 text-sm text-stone-500">
            Ajuste os dias em <b>Config</b> (plantões, refeições) e gere a semana.
          </p>
          <Botao variante="primario" className="mt-4" onClick={app.gerarNovoCardapio}>
            🎲 Gerar cardápio
          </Botao>
        </div>
      ) : (
        <>
          <div className="mb-4 space-y-2">
            {erroChave && <Aviso>{erroChave.erro}</Aviso>}
            {semReceita > 0 && (
              <Botao variante="primario" className="w-full" disabled={gerandoSemana} onClick={app.gerarReceitasDaSemana}>
                {gerandoSemana ? "Gerando receitas…" : `✨ Gerar receitas da semana (${semReceita})`}
              </Botao>
            )}
          </div>

          <div className="space-y-5">
            {DIAS.map((dia) => {
              const cfg = config.dias[dia];
              const refeicoes = cardapio.filter((r) => r.dia === dia);
              return (
                <section key={dia}>
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <h2 className="font-bold">{NOMES_DIAS[dia]}</h2>
                    {cfg.tempoMaxMin && (
                      <span className="rounded-full bg-orange-100 px-2 py-0.5 text-xs font-medium text-orange-800">
                        ⏱ {cfg.tempoMaxMin} min
                      </span>
                    )}
                    {cfg.observacao && (
                      <span className="rounded-full bg-stone-200 px-2 py-0.5 text-xs text-stone-700">{cfg.observacao}</span>
                    )}
                  </div>
                  {!cfg.cozinhar || refeicoes.length === 0 ? (
                    <p className="rounded-2xl bg-stone-100 px-3 py-3 text-sm text-stone-500">
                      {cfg.cozinhar ? "Sem refeições — clique em Regerar para preencher." : "Não vou cozinhar"}
                    </p>
                  ) : (
                    <div className="grid gap-2 sm:grid-cols-2">
                      {refeicoes.map((r) => (
                        <RefeicaoCard
                          key={r.tipo}
                          refeicao={r}
                          onVerReceita={() => {
                            setReceitaAberta({ dia: r.dia, tipo: r.tipo });
                            if (!app.receitaDe(r)) app.obterReceita(r);
                          }}
                          onEditar={() => setEditando({ dia: r.dia, tipo: r.tipo })}
                        />
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        </>
      )}

      {receitaAberta && (
        <ReceitaDrawer dia={receitaAberta.dia} tipo={receitaAberta.tipo} onFechar={() => setReceitaAberta(null)} />
      )}
      {refeicaoEditando && <EditarRefeicao refeicao={refeicaoEditando} onFechar={() => setEditando(null)} />}
    </>
  );
}
