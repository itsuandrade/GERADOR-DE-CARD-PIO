"use client";

import { useState } from "react";
import { useApp } from "@/components/AppStateProvider";
import { Botao, classeCampo, Drawer } from "@/components/ui";
import { NOMES_DIAS, NOMES_REFEICAO, type Refeicao } from "@/lib/types";

export function EditarRefeicao({ refeicao, onFechar }: { refeicao: Refeicao; onFechar: () => void }) {
  const { proteinas, carboidratos, atualizarRefeicao } = useApp();
  const [proteinaId, setProteinaId] = useState(refeicao.proteinaId);
  const [preparo, setPreparo] = useState(refeicao.preparoProteina ?? "");
  const [carboidratoId, setCarboidratoId] = useState(refeicao.carboidratoId);
  const [variacao, setVariacao] = useState(refeicao.variacaoCarbo ?? "");

  const proteina = proteinas.find((p) => p.id === proteinaId);
  const carbo = carboidratos.find((c) => c.id === carboidratoId);

  function salvar() {
    atualizarRefeicao(refeicao.dia, refeicao.tipo, {
      proteinaId,
      preparoProteina: preparo || undefined,
      carboidratoId,
      variacaoCarbo: variacao || undefined,
    });
    onFechar();
  }

  return (
    <Drawer aberto onFechar={onFechar} titulo={`Editar ${NOMES_REFEICAO[refeicao.tipo].toLowerCase()} de ${NOMES_DIAS[refeicao.dia].toLowerCase()}`}>
      <div className="space-y-4">
        <label className="block text-sm font-medium">
          Proteína
          <select
            className={`${classeCampo} mt-1`}
            value={proteinaId}
            onChange={(e) => {
              setProteinaId(e.target.value);
              const p = proteinas.find((x) => x.id === e.target.value);
              setPreparo(p?.preparos[0]?.nome ?? "");
            }}
          >
            {proteinas.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nome}
                {!p.ativa ? " (inativa)" : ""}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium">
          Preparo
          <select className={`${classeCampo} mt-1`} value={preparo} onChange={(e) => setPreparo(e.target.value)}>
            <option value="">— sem preparo específico —</option>
            {proteina?.preparos.map((p) => (
              <option key={p.nome} value={p.nome}>
                {p.nome}
                {p.rapido ? " ⚡" : ""}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium">
          Carboidrato
          <select
            className={`${classeCampo} mt-1`}
            value={carboidratoId}
            onChange={(e) => {
              setCarboidratoId(e.target.value);
              const c = carboidratos.find((x) => x.id === e.target.value);
              setVariacao(c?.variacoes[0] ?? "");
            }}
          >
            {carboidratos.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
                {!c.ativo ? " (inativo)" : ""}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium">
          Variação
          <select className={`${classeCampo} mt-1`} value={variacao} onChange={(e) => setVariacao(e.target.value)}>
            <option value="">— sem variação específica —</option>
            {carbo?.variacoes.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <Botao variante="fantasma" onClick={onFechar}>
            Cancelar
          </Botao>
          <Botao variante="primario" onClick={salvar}>
            Salvar
          </Botao>
        </div>
      </div>
    </Drawer>
  );
}
