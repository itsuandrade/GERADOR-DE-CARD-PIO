import type { Carboidrato, Configuracoes, DiaConfig, Proteina } from "./types";

export const PROTEINAS_INICIAIS: Proteina[] = [
  {
    id: "patinho-moido",
    nome: "Patinho moído",
    ativa: true,
    preparos: [
      { nome: "almôndega" },
      { nome: "escondidinho", carbosSugeridos: ["arroz"] }, // já leva purê
      { nome: "bolonhesa", carbosSugeridos: ["macarrao"] },
      { nome: "kafta" },
      { nome: "carne moída refogada", rapido: true },
    ],
  },
  {
    id: "peito-de-frango",
    nome: "Peito de frango em bifes",
    ativa: true,
    preparos: [
      { nome: "grelhado", rapido: true },
      { nome: "à milanesa na airfryer" },
      { nome: "desfiado" },
      { nome: "ao curry" },
      { nome: "acebolado", rapido: true },
    ],
  },
];

export const CARBOIDRATOS_INICIAIS: Carboidrato[] = [
  { id: "macarrao", nome: "Macarrão", ativo: true, variacoes: ["molho branco", "molho vermelho"] },
  { id: "arroz", nome: "Arroz", ativo: true, variacoes: ["branco", "à grega", "refogado com legumes"] },
  { id: "batata", nome: "Batata", ativo: true, variacoes: ["assada", "purê", "airfryer"] },
];

const diaPadrao = (): DiaConfig => ({ cozinhar: true, refeicoes: ["almoco", "jantar"] });

export const CONFIG_INICIAL: Configuracoes = {
  dias: {
    seg: diaPadrao(),
    ter: diaPadrao(),
    qua: diaPadrao(),
    qui: diaPadrao(),
    sex: diaPadrao(),
    sab: diaPadrao(),
    dom: diaPadrao(),
  },
  porcoes: 2,
  restricoesGerais: "",
};

export const TEMPO_PLANTAO_MIN = 20;
