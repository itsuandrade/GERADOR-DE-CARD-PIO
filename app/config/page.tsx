"use client";

import { useApp } from "@/components/AppStateProvider";
import { Botao, Cabecalho, Carregando, classeCampo, Interruptor } from "@/components/ui";
import { ESTADO_INICIAL } from "@/lib/storage";
import { TEMPO_PLANTAO_MIN } from "@/lib/seeds";
import { DIAS, NOMES_DIAS, NOMES_REFEICAO, TIPOS_REFEICAO, type DiaConfig, type DiaSemana } from "@/lib/types";

const OBS_PLANTAO = "dia de plantão";

export default function ConfigPage() {
  const { carregado, config, set } = useApp();
  if (!carregado) return <Carregando />;

  function atualizarDia(dia: DiaSemana, mudancas: Partial<DiaConfig>) {
    set("config", (c) => ({ ...c, dias: { ...c.dias, [dia]: { ...c.dias[dia], ...mudancas } } }));
  }

  function restaurar() {
    if (!window.confirm("Apagar tudo (cadastro, cardápio, receitas e lista) e voltar aos dados iniciais?")) return;
    (Object.keys(ESTADO_INICIAL) as (keyof typeof ESTADO_INICIAL)[]).forEach((k) => set(k, ESTADO_INICIAL[k] as never));
  }

  return (
    <>
      <Cabecalho titulo="Configurações" subtitulo="Vale para os próximos cardápios gerados" />

      <section className="mb-6 space-y-3 rounded-2xl border border-stone-200 bg-white p-4">
        <label className="flex items-center justify-between gap-3 text-sm font-medium">
          Porções por refeição
          <input
            type="number"
            min={1}
            max={20}
            className={`${classeCampo} w-20 text-center`}
            value={config.porcoes}
            onChange={(e) => {
              const n = Math.max(1, Math.min(20, Number(e.target.value) || 1));
              set("config", (c) => ({ ...c, porcoes: n }));
            }}
          />
        </label>
        <label className="block text-sm font-medium">
          Restrições e preferências
          <textarea
            className={`${classeCampo} mt-1`}
            rows={2}
            maxLength={500}
            placeholder="Ex.: sem lactose, pouco óleo, sem pimenta"
            value={config.restricoesGerais}
            onChange={(e) => set("config", (c) => ({ ...c, restricoesGerais: e.target.value }))}
          />
        </label>
      </section>

      <h2 className="mb-2 font-bold">Dias da semana</h2>
      <div className="space-y-3">
        {DIAS.map((dia) => {
          const cfg = config.dias[dia];
          const plantao = cfg.tempoMaxMin === TEMPO_PLANTAO_MIN && cfg.observacao === OBS_PLANTAO;
          return (
            <section key={dia} className={`rounded-2xl border bg-white p-4 ${cfg.cozinhar ? "border-stone-200" : "border-stone-200 opacity-70"}`}>
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-semibold">{NOMES_DIAS[dia]}</h3>
                <label className="flex items-center gap-2 text-sm text-stone-600">
                  Cozinhar
                  <Interruptor rotulo={`Cozinhar na ${NOMES_DIAS[dia]}`} ligado={cfg.cozinhar} onChange={(v) => atualizarDia(dia, { cozinhar: v })} />
                </label>
              </div>

              {cfg.cozinhar && (
                <div className="mt-3 space-y-3">
                  <div className="flex flex-wrap gap-2">
                    {TIPOS_REFEICAO.map((tipo) => {
                      const ativo = cfg.refeicoes.includes(tipo);
                      return (
                        <button
                          key={tipo}
                          type="button"
                          aria-pressed={ativo}
                          onClick={() =>
                            atualizarDia(dia, {
                              refeicoes: ativo ? cfg.refeicoes.filter((t) => t !== tipo) : TIPOS_REFEICAO.filter((t) => t === tipo || cfg.refeicoes.includes(t)),
                            })
                          }
                          className={`rounded-full border px-3 py-1 text-sm ${
                            ativo ? "border-orange-600 bg-orange-50 text-orange-800" : "border-stone-300 text-stone-500"
                          }`}
                        >
                          {ativo ? "✓ " : ""}
                          {NOMES_REFEICAO[tipo]}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      aria-pressed={plantao}
                      onClick={() =>
                        atualizarDia(
                          dia,
                          plantao
                            ? { tempoMaxMin: undefined, observacao: undefined }
                            : { tempoMaxMin: TEMPO_PLANTAO_MIN, observacao: OBS_PLANTAO },
                        )
                      }
                      className={`rounded-full border px-3 py-1 text-sm ${
                        plantao ? "border-red-600 bg-red-50 text-red-800" : "border-stone-300 text-stone-500"
                      }`}
                    >
                      🏥 Plantão
                    </button>
                  </div>
                  <div className="grid grid-cols-[7rem_1fr] gap-2">
                    <label className="text-xs text-stone-500">
                      Tempo máx. (min)
                      <input
                        type="number"
                        min={5}
                        max={300}
                        placeholder="livre"
                        className={`${classeCampo} mt-1`}
                        value={cfg.tempoMaxMin ?? ""}
                        onChange={(e) => {
                          const n = Number(e.target.value);
                          atualizarDia(dia, { tempoMaxMin: e.target.value === "" || !n ? undefined : Math.min(300, Math.max(1, Math.round(n))) });
                        }}
                      />
                    </label>
                    <label className="text-xs text-stone-500">
                      Observação
                      <input
                        type="text"
                        maxLength={120}
                        placeholder="Ex.: tenho mais tempo"
                        className={`${classeCampo} mt-1`}
                        value={cfg.observacao ?? ""}
                        onChange={(e) => atualizarDia(dia, { observacao: e.target.value || undefined })}
                      />
                    </label>
                  </div>
                </div>
              )}
            </section>
          );
        })}
      </div>

      <div className="mt-8 border-t border-stone-200 pt-4">
        <Botao variante="perigo" onClick={restaurar}>
          Restaurar dados iniciais
        </Botao>
      </div>
    </>
  );
}
