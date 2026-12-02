import { describe, expect, it } from "vitest";
import { gerarCardapio, slotsDaSemana, sortearRefeicao } from "@/lib/gerador";
import { CARBOIDRATOS_INICIAIS, CONFIG_INICIAL, PROTEINAS_INICIAIS } from "@/lib/seeds";
import type { Carboidrato, Configuracoes, Proteina, Refeicao } from "@/lib/types";

const base = { proteinas: PROTEINAS_INICIAIS, carboidratos: CARBOIDRATOS_INICIAIS, config: CONFIG_INICIAL };

function contar<T>(itens: T[], chave: (t: T) => string): Map<string, number> {
  const m = new Map<string, number>();
  for (const i of itens) m.set(chave(i), (m.get(chave(i)) ?? 0) + 1);
  return m;
}

describe("gerarCardapio", () => {
  it("preenche todos os slots da semana", () => {
    const cardapio = gerarCardapio({ ...base, seed: 1 });
    expect(cardapio).toHaveLength(14);
    expect(cardapio.every((r) => !r.travada)).toBe(true);
  });

  it("é reproduzível com a mesma seed", () => {
    expect(gerarCardapio({ ...base, seed: 42 })).toEqual(gerarCardapio({ ...base, seed: 42 }));
  });

  it("respeita dias sem cozinhar e refeições escolhidas", () => {
    const config: Configuracoes = {
      ...CONFIG_INICIAL,
      dias: {
        ...CONFIG_INICIAL.dias,
        sab: { cozinhar: false, refeicoes: ["almoco", "jantar"] },
        dom: { cozinhar: true, refeicoes: ["almoco"] },
      },
    };
    const cardapio = gerarCardapio({ ...base, config, seed: 3 });
    expect(cardapio).toHaveLength(11);
    expect(cardapio.some((r) => r.dia === "sab")).toBe(false);
    expect(cardapio.filter((r) => r.dia === "dom").map((r) => r.tipo)).toEqual(["almoco"]);
  });

  it("preserva refeições travadas", () => {
    const travada: Refeicao = {
      dia: "qua",
      tipo: "jantar",
      proteinaId: "patinho-moido",
      preparoProteina: "bolonhesa",
      carboidratoId: "macarrao",
      variacaoCarbo: "molho vermelho",
      travada: true,
      receitaId: "r1",
    };
    for (let seed = 0; seed < 20; seed++) {
      const cardapio = gerarCardapio({ ...base, atual: [travada], seed });
      expect(cardapio.find((r) => r.dia === "qua" && r.tipo === "jantar")).toEqual(travada);
    }
  });

  it("não repete a mesma proteína em refeições consecutivas", () => {
    for (let seed = 0; seed < 50; seed++) {
      const cardapio = gerarCardapio({ ...base, seed });
      for (let i = 1; i < cardapio.length; i++) {
        expect(cardapio[i].proteinaId).not.toBe(cardapio[i - 1].proteinaId);
      }
    }
  });

  it("evita repetir proteína ao lado de uma refeição travada", () => {
    const travada: Refeicao = {
      dia: "ter",
      tipo: "almoco",
      proteinaId: "peito-de-frango",
      preparoProteina: "grelhado",
      carboidratoId: "arroz",
      variacaoCarbo: "branco",
      travada: true,
    };
    for (let seed = 0; seed < 30; seed++) {
      const cardapio = gerarCardapio({ ...base, atual: [travada], seed });
      const i = cardapio.findIndex((r) => r.dia === "ter" && r.tipo === "almoco");
      expect(cardapio[i - 1].proteinaId).not.toBe("peito-de-frango");
      expect(cardapio[i + 1].proteinaId).not.toBe("peito-de-frango");
    }
  });

  it("não repete combinações e varia os preparos", () => {
    for (let seed = 0; seed < 30; seed++) {
      const cardapio = gerarCardapio({ ...base, seed });
      const combos = cardapio.map((r) => `${r.proteinaId}:${r.preparoProteina}|${r.carboidratoId}:${r.variacaoCarbo}`);
      expect(new Set(combos).size).toBe(combos.length);
      // 10 preparos para 14 refeições: cada preparo aparece no máximo 2 vezes,
      // e todos os 10 são usados antes de repetir.
      const preparos = contar(cardapio, (r) => `${r.proteinaId}:${r.preparoProteina}`);
      expect(preparos.size).toBe(10);
      expect(Math.max(...preparos.values())).toBeLessThanOrEqual(2);
    }
  });

  it("não repete preparo quando há preparos suficientes", () => {
    const config: Configuracoes = {
      ...CONFIG_INICIAL,
      dias: Object.fromEntries(
        Object.entries(CONFIG_INICIAL.dias).map(([d, c]) => [d, { ...c, refeicoes: ["jantar"] }]),
      ) as Configuracoes["dias"],
    };
    const cardapio = gerarCardapio({ ...base, config, seed: 9 });
    expect(cardapio).toHaveLength(7);
    const preparos = cardapio.map((r) => `${r.proteinaId}:${r.preparoProteina}`);
    expect(new Set(preparos).size).toBe(7);
  });

  it("distribui proteínas e carboidratos de forma equilibrada", () => {
    for (let seed = 0; seed < 30; seed++) {
      const cardapio = gerarCardapio({ ...base, seed });
      const prot = [...contar(cardapio, (r) => r.proteinaId).values()];
      expect(Math.max(...prot) - Math.min(...prot)).toBeLessThanOrEqual(1);
      const carb = contar(cardapio, (r) => r.carboidratoId);
      expect(carb.size).toBe(3);
      // 14 refeições / 3 carbos ≈ 4,67; tolera um desvio pequeno por causa dos carbos sugeridos
      expect(Math.max(...carb.values()) - Math.min(...carb.values())).toBeLessThanOrEqual(2);
    }
  });

  it("prioriza os carboidratos sugeridos do preparo", () => {
    for (let seed = 0; seed < 30; seed++) {
      const cardapio = gerarCardapio({ ...base, seed });
      for (const r of cardapio.filter((x) => x.preparoProteina === "bolonhesa")) {
        expect(r.carboidratoId).toBe("macarrao");
      }
    }
  });

  it("prefere preparos rápidos em dia de plantão", () => {
    const config: Configuracoes = {
      ...CONFIG_INICIAL,
      dias: { ...CONFIG_INICIAL.dias, seg: { cozinhar: true, refeicoes: ["jantar"], tempoMaxMin: 20 } },
    };
    for (let seed = 0; seed < 20; seed++) {
      const seg = gerarCardapio({ ...base, config, seed }).find((r) => r.dia === "seg")!;
      const proteina = PROTEINAS_INICIAIS.find((p) => p.id === seg.proteinaId)!;
      expect(proteina.preparos.find((p) => p.nome === seg.preparoProteina)?.rapido).toBe(true);
    }
  });

  it("funciona com uma proteína só (relaxa a regra de consecutivas)", () => {
    const proteinas = [PROTEINAS_INICIAIS[0]];
    const cardapio = gerarCardapio({ ...base, proteinas, seed: 5 });
    expect(cardapio).toHaveLength(14);
    expect(cardapio.every((r) => r.proteinaId === "patinho-moido")).toBe(true);
    const combos = cardapio.map((r) => `${r.preparoProteina}|${r.carboidratoId}:${r.variacaoCarbo}`);
    expect(new Set(combos).size).toBe(14);
  });

  it("funciona com um preparo só", () => {
    const proteinas: Proteina[] = [
      { id: "a", nome: "Frango", ativa: true, preparos: [{ nome: "grelhado" }] },
      { id: "b", nome: "Carne", ativa: true, preparos: [{ nome: "moída" }] },
    ];
    const cardapio = gerarCardapio({ ...base, proteinas, seed: 2 });
    expect(cardapio).toHaveLength(14);
    for (let i = 1; i < cardapio.length; i++) expect(cardapio[i].proteinaId).not.toBe(cardapio[i - 1].proteinaId);
  });

  it("nunca falha com cadastro mínimo ou vazio", () => {
    const proteinas: Proteina[] = [{ id: "a", nome: "Ovo", ativa: true, preparos: [] }];
    const carboidratos: Carboidrato[] = [{ id: "c", nome: "Pão", ativo: true, variacoes: [] }];
    const cardapio = gerarCardapio({ ...base, proteinas, carboidratos, seed: 1 });
    expect(cardapio).toHaveLength(14);
    expect(cardapio[0].preparoProteina).toBeUndefined();
    expect(gerarCardapio({ ...base, proteinas: [], seed: 1 })).toEqual([]);
  });

  it("usa todos os itens se nenhum estiver ativo", () => {
    const proteinas = PROTEINAS_INICIAIS.map((p) => ({ ...p, ativa: false }));
    expect(gerarCardapio({ ...base, proteinas, seed: 1 })).toHaveLength(14);
  });

  it("ignora inativos quando há ativos", () => {
    const proteinas = PROTEINAS_INICIAIS.map((p, i) => ({ ...p, ativa: i === 0 }));
    const cardapio = gerarCardapio({ ...base, proteinas, seed: 1 });
    expect(cardapio.every((r) => r.proteinaId === "patinho-moido")).toBe(true);
  });
});

describe("sortearRefeicao", () => {
  it("troca só a refeição pedida e mantém as travas", () => {
    const original = gerarCardapio({ ...base, seed: 7 });
    original[0] = { ...original[0], travada: true };
    const novo = sortearRefeicao({ ...base, atual: original, dia: "qua", tipo: "almoco", seed: 7 });
    expect(novo).toHaveLength(original.length);
    for (let i = 0; i < novo.length; i++) {
      const r = novo[i];
      if (r.dia === "qua" && r.tipo === "almoco") continue;
      expect(r).toEqual(original[i]);
    }
    const antes = original.find((r) => r.dia === "qua" && r.tipo === "almoco")!;
    const depois = novo.find((r) => r.dia === "qua" && r.tipo === "almoco")!;
    expect(`${depois.proteinaId}${depois.preparoProteina}${depois.carboidratoId}${depois.variacaoCarbo}`).not.toBe(
      `${antes.proteinaId}${antes.preparoProteina}${antes.carboidratoId}${antes.variacaoCarbo}`,
    );
  });
});

describe("slotsDaSemana", () => {
  it("ordena almoço antes do jantar", () => {
    const slots = slotsDaSemana(CONFIG_INICIAL);
    expect(slots.slice(0, 2).map((s) => s.tipo)).toEqual(["almoco", "jantar"]);
  });
});
