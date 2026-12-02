"use client";

import { useApp } from "@/components/AppStateProvider";
import { CarboidratoCard } from "@/components/ingredientes/CarboidratoCard";
import { NovoTexto } from "@/components/ingredientes/NovoTexto";
import { ProteinaCard } from "@/components/ingredientes/ProteinaCard";
import { Cabecalho, Carregando } from "@/components/ui";
import { novoId, slugify } from "@/lib/util";

export default function IngredientesPage() {
  const { carregado, proteinas, carboidratos, set } = useApp();
  if (!carregado) return <Carregando />;

  const ativasP = proteinas.filter((p) => p.ativa).length;
  const ativosC = carboidratos.filter((c) => c.ativo).length;

  return (
    <>
      <Cabecalho titulo="Ingredientes" subtitulo="O que entra no sorteio da semana" />

      <section className="mb-8">
        <h2 className="mb-2 font-bold">
          Proteínas <span className="text-sm font-normal text-stone-500">({ativasP} ativas)</span>
        </h2>
        <div className="space-y-3">
          {proteinas.map((p) => (
            <ProteinaCard
              key={p.id}
              proteina={p}
              carboidratos={carboidratos}
              onChange={(nova) => set("proteinas", (ps) => ps.map((x) => (x.id === p.id ? nova : x)))}
              onRemover={() => set("proteinas", (ps) => ps.filter((x) => x.id !== p.id))}
            />
          ))}
          <div className="rounded-2xl border border-dashed border-stone-300 p-3">
            <NovoTexto
              placeholder="Nova proteína (ex.: Ovos, Tilápia)"
              onAdicionar={(nome) =>
                set("proteinas", (ps) => [...ps, { id: novoId(slugify(nome) || "proteina"), nome, preparos: [], ativa: true }])
              }
            />
          </div>
        </div>
      </section>

      <section>
        <h2 className="mb-2 font-bold">
          Carboidratos <span className="text-sm font-normal text-stone-500">({ativosC} ativos)</span>
        </h2>
        <div className="space-y-3">
          {carboidratos.map((c) => (
            <CarboidratoCard
              key={c.id}
              carboidrato={c}
              onChange={(novo) => set("carboidratos", (cs) => cs.map((x) => (x.id === c.id ? novo : x)))}
              onRemover={() => set("carboidratos", (cs) => cs.filter((x) => x.id !== c.id))}
            />
          ))}
          <div className="rounded-2xl border border-dashed border-stone-300 p-3">
            <NovoTexto
              placeholder="Novo carboidrato (ex.: Mandioca)"
              onAdicionar={(nome) =>
                set("carboidratos", (cs) => [...cs, { id: novoId(slugify(nome) || "carbo"), nome, variacoes: [], ativo: true }])
              }
            />
          </div>
        </div>
      </section>
    </>
  );
}
