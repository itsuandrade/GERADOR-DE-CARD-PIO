import {
  DIAS,
  TIPOS_REFEICAO,
  type Carboidrato,
  type Configuracoes,
  type DiaSemana,
  type Proteina,
  type Refeicao,
  type TipoRefeicao,
} from "./types";

/**
 * Gerador de cardápio semanal — função pura.
 *
 * Estratégia: percorre os "slots" (dia + refeição) em ordem, e para cada slot livre
 * avalia todas as combinações possíveis com uma pontuação de penalidades. Cada regra
 * de variedade tem um peso numa ordem de grandeza diferente, então uma regra de maior
 * prioridade sempre vence as de menor. Quando não dá para cumprir uma regra (poucos
 * itens ativos), a penalidade simplesmente é paga e a geração segue — nunca falha.
 */

// Pesos (maior = mais prioritário). Ver regras no CLAUDE.md.
const PESO = {
  proteinaConsecutiva: 1_000_000, // regra 2
  combinacaoRepetida: 100_000, // regra 3
  preparoRepetido: 10_000, // regra 4
  // Carbo sugerido pelo preparo: fica acima do equilíbrio de 1 unidade porque
  // costuma indicar combinações que não fazem sentido culinário (bolonhesa sem macarrão).
  carboNaoSugerido: 150,
  equilibrio: 100, // regra 5 (por refeição já usada)
  preparoLento: 60, // dia com pouco tempo e preparo não rápido
  variacaoRepetida: 10, // regra 6
} as const;

/** Até quantos minutos um dia é considerado "com pouco tempo". */
export const LIMITE_DIA_CORRIDO_MIN = 30;

export type Slot = { dia: DiaSemana; tipo: TipoRefeicao; tempoMaxMin?: number };

export type OpcoesGerador = {
  proteinas: Proteina[];
  carboidratos: Carboidrato[];
  config: Configuracoes;
  /** Cardápio atual: refeições travadas são preservadas. */
  atual?: Refeicao[];
  seed?: number;
  /** Combinações a evitar (contam como já usadas). Usado no "sortear de novo". */
  evitar?: Refeicao[];
};

type Candidato = {
  proteinaId: string;
  preparo?: string;
  preparoRapido: boolean;
  carbosSugeridos?: string[];
  carboidratoId: string;
  variacao?: string;
};

export function chaveSlot(dia: DiaSemana, tipo: TipoRefeicao): string {
  return `${dia}-${tipo}`;
}

/** Slots da semana em ordem cronológica, respeitando dias sem cozinhar. */
export function slotsDaSemana(config: Configuracoes): Slot[] {
  const slots: Slot[] = [];
  for (const dia of DIAS) {
    const cfg = config.dias[dia];
    if (!cfg?.cozinhar) continue;
    for (const tipo of TIPOS_REFEICAO) {
      if (cfg.refeicoes.includes(tipo)) slots.push({ dia, tipo, tempoMaxMin: cfg.tempoMaxMin });
    }
  }
  return slots;
}

/** PRNG determinístico (mulberry32) para resultados reproduzíveis com seed. */
export function criarRng(seed?: number): () => number {
  if (seed === undefined) return Math.random;
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function chaveCombinacaoRefeicao(r: {
  proteinaId: string;
  preparoProteina?: string;
  carboidratoId: string;
  variacaoCarbo?: string;
}): string {
  return `${r.proteinaId}:${r.preparoProteina ?? ""}|${r.carboidratoId}:${r.variacaoCarbo ?? ""}`;
}

function listarCandidatos(proteinas: Proteina[], carboidratos: Carboidrato[]): Candidato[] {
  const candidatos: Candidato[] = [];
  for (const p of proteinas) {
    const preparos = p.preparos.length > 0 ? p.preparos : [undefined];
    for (const prep of preparos) {
      for (const c of carboidratos) {
        const variacoes = c.variacoes.length > 0 ? c.variacoes : [undefined];
        for (const v of variacoes) {
          candidatos.push({
            proteinaId: p.id,
            preparo: prep?.nome,
            preparoRapido: !!prep?.rapido,
            carbosSugeridos: prep?.carbosSugeridos?.length ? prep.carbosSugeridos : undefined,
            carboidratoId: c.id,
            variacao: v,
          });
        }
      }
    }
  }
  return candidatos;
}

function incrementar(mapa: Map<string, number>, chave: string) {
  mapa.set(chave, (mapa.get(chave) ?? 0) + 1);
}

/** Usa os itens ativos; se nenhum estiver ativo, usa todos (nunca falhar). */
function selecionarAtivos<T>(itens: T[], ativo: (t: T) => boolean): T[] {
  const ativos = itens.filter(ativo);
  return ativos.length > 0 ? ativos : itens;
}

/**
 * Passada de trás para frente: para cada slot, quais proteínas permitem completar
 * o resto da semana sem repetir proteína em refeições consecutivas (considerando as
 * travadas). Sem isso, a escolha gulosa pode "errar a paridade" antes de uma travada.
 */
function proteinasViaveis(resultado: (Refeicao | undefined)[], ids: string[]): Set<string>[] {
  const viaveis: Set<string>[] = new Array(resultado.length);
  for (let i = resultado.length - 1; i >= 0; i--) {
    const seguinte = viaveis[i + 1];
    const fixa = resultado[i]?.proteinaId;
    if (fixa !== undefined) {
      viaveis[i] = new Set([fixa]);
      continue;
    }
    const possiveis = ids.filter((p) => !seguinte || [...seguinte].some((q) => q !== p));
    // Se nada for viável (ex.: 1 proteína só), relaxa a regra.
    viaveis[i] = new Set(possiveis.length > 0 ? possiveis : ids);
  }
  return viaveis;
}

export function gerarCardapio(opcoes: OpcoesGerador): Refeicao[] {
  const { config, atual = [], seed } = opcoes;
  const rng = criarRng(seed);
  const proteinas = selecionarAtivos(opcoes.proteinas, (p) => p.ativa);
  const carboidratos = selecionarAtivos(opcoes.carboidratos, (c) => c.ativo);
  const slots = slotsDaSemana(config);

  // Refeições travadas válidas (slot ainda existe) são mantidas como estão.
  const travadas = new Map<string, Refeicao>();
  for (const r of atual) {
    if (r.travada) travadas.set(chaveSlot(r.dia, r.tipo), r);
  }
  const resultado: (Refeicao | undefined)[] = slots.map((s) => travadas.get(chaveSlot(s.dia, s.tipo)));

  if (proteinas.length === 0 || carboidratos.length === 0) {
    return resultado.filter((r): r is Refeicao => !!r);
  }

  const candidatos = listarCandidatos(proteinas, carboidratos);
  const variasProteinas = new Set(proteinas.map((p) => p.id)).size >= 2;

  // Contadores começam com as travadas.
  const usoProteina = new Map<string, number>();
  const usoCarbo = new Map<string, number>();
  const usoPreparo = new Map<string, number>();
  const usoVariacao = new Map<string, number>();
  const usoCombinacao = new Map<string, number>();
  const registrar = (r: Refeicao) => {
    incrementar(usoProteina, r.proteinaId);
    incrementar(usoCarbo, r.carboidratoId);
    if (r.preparoProteina) incrementar(usoPreparo, `${r.proteinaId}:${r.preparoProteina}`);
    incrementar(usoVariacao, `${r.carboidratoId}:${r.variacaoCarbo ?? ""}`);
    incrementar(usoCombinacao, chaveCombinacaoRefeicao(r));
  };
  for (const r of resultado) if (r) registrar(r);
  for (const r of opcoes.evitar ?? []) incrementar(usoCombinacao, chaveCombinacaoRefeicao(r));

  const viaveis = proteinasViaveis(resultado, [...new Set(proteinas.map((p) => p.id))]);

  for (let i = 0; i < slots.length; i++) {
    if (resultado[i]) continue;
    const slot = slots[i];
    const anterior = resultado[i - 1];
    const proxima = resultado[i + 1]; // só definida se travada
    const diaCorrido = slot.tempoMaxMin !== undefined && slot.tempoMaxMin <= LIMITE_DIA_CORRIDO_MIN;

    let melhor: Candidato | undefined;
    let melhorPontos = Infinity;
    let melhorDesempate = Infinity;

    for (const c of candidatos) {
      let pontos = 0;
      if (variasProteinas) {
        if (anterior?.proteinaId === c.proteinaId) pontos += PESO.proteinaConsecutiva;
        if (proxima?.proteinaId === c.proteinaId) pontos += PESO.proteinaConsecutiva;
        if (!viaveis[i].has(c.proteinaId)) pontos += PESO.proteinaConsecutiva;
      }
      const combinacao = chaveCombinacaoRefeicao({
        proteinaId: c.proteinaId,
        preparoProteina: c.preparo,
        carboidratoId: c.carboidratoId,
        variacaoCarbo: c.variacao,
      });
      pontos += PESO.combinacaoRepetida * (usoCombinacao.get(combinacao) ?? 0);
      if (c.preparo) pontos += PESO.preparoRepetido * (usoPreparo.get(`${c.proteinaId}:${c.preparo}`) ?? 0);
      if (c.carbosSugeridos && !c.carbosSugeridos.includes(c.carboidratoId)) pontos += PESO.carboNaoSugerido;
      pontos += PESO.equilibrio * ((usoProteina.get(c.proteinaId) ?? 0) + (usoCarbo.get(c.carboidratoId) ?? 0));
      if (diaCorrido && !c.preparoRapido) pontos += PESO.preparoLento;
      pontos += PESO.variacaoRepetida * (usoVariacao.get(`${c.carboidratoId}:${c.variacao ?? ""}`) ?? 0);

      const desempate = rng();
      if (pontos < melhorPontos || (pontos === melhorPontos && desempate < melhorDesempate)) {
        melhor = c;
        melhorPontos = pontos;
        melhorDesempate = desempate;
      }
    }

    if (!melhor) continue;
    const refeicao: Refeicao = {
      dia: slot.dia,
      tipo: slot.tipo,
      proteinaId: melhor.proteinaId,
      preparoProteina: melhor.preparo,
      carboidratoId: melhor.carboidratoId,
      variacaoCarbo: melhor.variacao,
      travada: false,
    };
    resultado[i] = refeicao;
    registrar(refeicao);
  }

  return resultado.filter((r): r is Refeicao => !!r);
}

/**
 * Sorteia de novo uma única refeição, mantendo todas as outras como estão
 * e evitando repetir a combinação atual dessa refeição.
 */
export function sortearRefeicao(
  opcoes: OpcoesGerador & { dia: DiaSemana; tipo: TipoRefeicao },
): Refeicao[] {
  const { dia, tipo, atual = [] } = opcoes;
  const alvo = chaveSlot(dia, tipo);
  const original = atual.find((r) => chaveSlot(r.dia, r.tipo) === alvo);

  // Todas as outras ficam "travadas" temporariamente; a original entra em `evitar`.
  const fixas = atual
    .filter((r) => chaveSlot(r.dia, r.tipo) !== alvo)
    .map((r) => ({ ...r, travada: true }));

  const gerado = gerarCardapio({
    ...opcoes,
    atual: fixas,
    evitar: original ? [...(opcoes.evitar ?? []), original] : opcoes.evitar,
  });

  const travadaPorId = new Map(atual.map((r) => [chaveSlot(r.dia, r.tipo), r.travada]));
  return gerado.map((r) => {
    const chave = chaveSlot(r.dia, r.tipo);
    if (chave === alvo) return { ...r, travada: false };
    return { ...r, travada: travadaPorId.get(chave) ?? false };
  });
}
