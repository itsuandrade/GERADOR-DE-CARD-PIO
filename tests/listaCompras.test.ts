import { describe, expect, it } from "vitest";
import { chaveItem, gerarListaCompras, listaParaTexto } from "@/lib/listaCompras";
import { paraBase, paraExibicao } from "@/lib/unidades";
import type { Ingrediente, Receita } from "@/lib/types";

function receita(titulo: string, ingredientes: Ingrediente[]): Receita {
  return {
    id: titulo,
    chaveCombinacao: titulo,
    titulo,
    tempoPreparoMin: 20,
    porcoes: 2,
    ingredientes,
    passos: ["fazer"],
    favorita: false,
  };
}

const ing = (item: string, quantidade: number | null, unidade: string, categoria: Ingrediente["categoria"] = "hortifruti"): Ingrediente => ({
  item,
  quantidade,
  unidade,
  categoria,
});

describe("unidades", () => {
  it("converte para base e de volta", () => {
    expect(paraBase(1.5, "kg")).toEqual({ quantidade: 1500, unidade: "g" });
    expect(paraBase(2, "L")).toEqual({ quantidade: 2000, unidade: "ml" });
    expect(paraBase(3, "unidades")).toEqual({ quantidade: 3, unidade: "un" });
    expect(paraExibicao(1500, "g")).toEqual({ quantidade: 1.5, unidade: "kg" });
    expect(paraExibicao(250, "ml")).toEqual({ quantidade: 250, unidade: "ml" });
  });
});

describe("gerarListaCompras", () => {
  it("soma o mesmo item com unidades compatíveis (g + kg)", () => {
    const lista = gerarListaCompras([
      receita("A", [ing("patinho moído", 500, "g", "carnes")]),
      receita("B", [ing("Patinho moído ", 0.7, "kg", "carnes")]),
    ]);
    expect(lista).toHaveLength(1);
    expect(lista[0]).toMatchObject({ item: "patinho moído", quantidade: 1.2, unidade: "kg", usadoEm: ["A", "B"] });
  });

  it("soma ml e l", () => {
    const lista = gerarListaCompras([
      receita("A", [ing("leite", 300, "ml", "laticinios")]),
      receita("B", [ing("leite", 0.2, "l", "laticinios")]),
    ]);
    expect(lista[0]).toMatchObject({ quantidade: 500, unidade: "ml" });
  });

  it("lista separado quando as unidades são incompatíveis", () => {
    const lista = gerarListaCompras([
      receita("A", [ing("cebola", 2, "un")]),
      receita("B", [ing("cebola", 150, "g")]),
    ]);
    expect(lista).toHaveLength(2);
    expect(lista.map((i) => i.unidade).sort()).toEqual(["g", "un"]);
  });

  it("agrupa itens 'a gosto' sem somar", () => {
    const lista = gerarListaCompras([
      receita("A", [ing("sal", null, "a gosto", "temperos")]),
      receita("B", [ing("sal", null, "a gosto", "temperos")]),
    ]);
    expect(lista).toHaveLength(1);
    expect(lista[0]).toMatchObject({ quantidade: null, unidade: "a gosto", usadoEm: ["A", "B"] });
  });

  it("soma quando a mesma receita aparece em duas refeições, sem duplicar usadoEm", () => {
    const r = receita("Frango grelhado", [ing("peito de frango", 400, "g", "carnes")]);
    const lista = gerarListaCompras([r, r]);
    expect(lista[0]).toMatchObject({ quantidade: 800, usadoEm: ["Frango grelhado"] });
  });

  it("ordena por categoria e aplica o estado salvo", () => {
    const itens = [ing("tomate", 2, "un"), ing("frango", 300, "g", "carnes"), ing("arroz", 200, "g", "mercearia")];
    const estado = { [chaveItem({ item: "tomate", quantidade: 2, unidade: "un" })]: { marcado: true, jaTenhoEmCasa: true } };
    const lista = gerarListaCompras([receita("A", itens)], estado);
    expect(lista.map((i) => i.categoria)).toEqual(["carnes", "hortifruti", "mercearia"]);
    expect(lista.find((i) => i.item === "tomate")).toMatchObject({ marcado: true, jaTenhoEmCasa: true });
  });

  it("a chave do item é estável entre kg e g", () => {
    expect(chaveItem({ item: "Batata", quantidade: 1, unidade: "kg" })).toBe(chaveItem({ item: "batata", quantidade: 500, unidade: "g" }));
  });
});

describe("listaParaTexto", () => {
  it("gera texto por categoria e oculta o que já tenho em casa", () => {
    const lista = gerarListaCompras([receita("A", [ing("cebola", 2, "un"), ing("arroz", 1500, "g", "mercearia")])]);
    lista[0].jaTenhoEmCasa = true; // cebola
    const texto = listaParaTexto(lista);
    expect(texto).toContain("*Mercearia*");
    expect(texto).toContain("arroz — 1,5 kg");
    expect(texto).not.toContain("cebola");
  });
});
