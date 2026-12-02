"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ErroReceita, pedirReceita } from "@/lib/apiReceita";
import { chaveSlot, gerarCardapio, sortearRefeicao } from "@/lib/gerador";
import { carregarEstado, ESTADO_INICIAL, salvar, type EstadoApp } from "@/lib/storage";
import type { DiaSemana, Receita, Refeicao, TipoRefeicao } from "@/lib/types";
import { buscarReceitaEmCache, chaveCombinacao, emParalelo, novoId } from "@/lib/util";

type Atualizador<T> = T | ((anterior: T) => T);

type StatusReceita = { carregando?: boolean; erro?: string; codigoErro?: string };

type ContextoApp = EstadoApp & {
  carregado: boolean;
  statusReceitas: Record<string, StatusReceita>;
  gerandoSemana: boolean;
  set: <K extends keyof EstadoApp>(chave: K, valor: Atualizador<EstadoApp[K]>) => void;
  gerarNovoCardapio: () => void;
  sortear: (dia: DiaSemana, tipo: TipoRefeicao) => void;
  atualizarRefeicao: (dia: DiaSemana, tipo: TipoRefeicao, mudancas: Partial<Refeicao>) => void;
  /** Busca no cache ou gera com IA. Retorna o código do erro, ou null se deu certo. */
  obterReceita: (refeicao: Refeicao, opcoes?: { outra?: boolean }) => Promise<string | null>;
  gerarReceitasDaSemana: () => Promise<void>;
  receitaDe: (refeicao: Refeicao) => Receita | undefined;
  alternarFavorita: (receitaId: string) => void;
};

const Contexto = createContext<ContextoApp | null>(null);

const LIMITE_PARALELO = 3;
const ERROS_FATAIS = new Set(["sem_chave", "chave_invalida", "limite", "erro"]);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<EstadoApp>(ESTADO_INICIAL);
  const [carregado, setCarregado] = useState(false);
  const [statusReceitas, setStatusReceitas] = useState<Record<string, StatusReceita>>({});
  const [gerandoSemana, setGerandoSemana] = useState(false);
  const estadoRef = useRef(estado);
  useEffect(() => {
    estadoRef.current = estado;
  }, [estado]);

  // Carrega do localStorage só no client, depois da hidratação.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- leitura única de um sistema externo
    setEstado(carregarEstado());
    setCarregado(true);
  }, []);

  // Persiste cada fatia quando muda (depois de carregar).
  const anterior = useRef<EstadoApp | null>(null);
  useEffect(() => {
    if (!carregado) return;
    const prev = anterior.current;
    (Object.keys(estado) as (keyof EstadoApp)[]).forEach((k) => {
      if (!prev || prev[k] !== estado[k]) salvar(k, estado[k] as never);
    });
    anterior.current = estado;
  }, [estado, carregado]);

  const set = useCallback(<K extends keyof EstadoApp>(chave: K, valor: Atualizador<EstadoApp[K]>) => {
    setEstado((e) => ({
      ...e,
      [chave]: typeof valor === "function" ? (valor as (a: EstadoApp[K]) => EstadoApp[K])(e[chave]) : valor,
    }));
  }, []);

  /** Dados da refeição necessários para a receita e para a chave de cache. */
  const contextoRefeicao = useCallback((r: Refeicao, e: EstadoApp) => {
    const proteina = e.proteinas.find((p) => p.id === r.proteinaId);
    const carbo = e.carboidratos.find((c) => c.id === r.carboidratoId);
    if (!proteina || !carbo) return null;
    const dia = e.config.dias[r.dia];
    return {
      proteina,
      carbo,
      dia,
      chave: chaveCombinacao(proteina, r.preparoProteina, carbo, r.variacaoCarbo),
      tempoMaxMin: dia.tempoMaxMin,
      porcoes: e.config.porcoes,
    };
  }, []);

  /** Liga as refeições a receitas já em cache (mesma combinação, tempo e porções). */
  const vincularCache = useCallback(
    (cardapio: Refeicao[], e: EstadoApp): Refeicao[] =>
      cardapio.map((r) => {
        if (r.receitaId) return r;
        const ctx = contextoRefeicao(r, e);
        if (!ctx) return r;
        const cache = buscarReceitaEmCache(e.receitas, ctx.chave, ctx.tempoMaxMin, ctx.porcoes);
        return cache ? { ...r, receitaId: cache.id } : r;
      }),
    [contextoRefeicao],
  );

  const gerarNovoCardapio = useCallback(() => {
    setEstado((e) => {
      const novo = gerarCardapio({
        proteinas: e.proteinas,
        carboidratos: e.carboidratos,
        config: e.config,
        atual: e.cardapio,
      });
      return { ...e, cardapio: vincularCache(novo, e), listaCompras: {} };
    });
    setStatusReceitas({});
  }, [vincularCache]);

  const sortear = useCallback(
    (dia: DiaSemana, tipo: TipoRefeicao) => {
      setEstado((e) => {
        const novo = sortearRefeicao({
          proteinas: e.proteinas,
          carboidratos: e.carboidratos,
          config: e.config,
          atual: e.cardapio,
          dia,
          tipo,
        }).map((r) => (r.dia === dia && r.tipo === tipo ? { ...r, receitaId: undefined } : r));
        return { ...e, cardapio: vincularCache(novo, e) };
      });
      setStatusReceitas((s) => ({ ...s, [chaveSlot(dia, tipo)]: {} }));
    },
    [vincularCache],
  );

  const atualizarRefeicao = useCallback(
    (dia: DiaSemana, tipo: TipoRefeicao, mudancas: Partial<Refeicao>) => {
      setEstado((e) => {
        const mudouCombinacao = ["proteinaId", "preparoProteina", "carboidratoId", "variacaoCarbo"].some(
          (k) => k in mudancas,
        );
        const cardapio = e.cardapio.map((r) => {
          if (r.dia !== dia || r.tipo !== tipo) return r;
          const nova = { ...r, ...mudancas };
          return mudouCombinacao ? { ...nova, receitaId: undefined } : nova;
        });
        return { ...e, cardapio: mudouCombinacao ? vincularCache(cardapio, e) : cardapio };
      });
    },
    [vincularCache],
  );

  const receitaDe = useCallback(
    (r: Refeicao) => (r.receitaId ? estado.receitas.find((x) => x.id === r.receitaId) : undefined),
    [estado.receitas],
  );

  const obterReceita = useCallback(
    async (refeicao: Refeicao, opcoes?: { outra?: boolean }) => {
      const e = estadoRef.current;
      const slot = chaveSlot(refeicao.dia, refeicao.tipo);
      const ctx = contextoRefeicao(refeicao, e);
      if (!ctx) {
        setStatusReceitas((s) => ({ ...s, [slot]: { erro: "Proteína ou carboidrato não existe mais no cadastro." } }));
        return "cadastro";
      }

      const ligar = (receitaId: string) =>
        setEstado((atual) => ({
          ...atual,
          cardapio: atual.cardapio.map((r) => (r.dia === refeicao.dia && r.tipo === refeicao.tipo ? { ...r, receitaId } : r)),
        }));

      if (!opcoes?.outra) {
        const cache = buscarReceitaEmCache(e.receitas, ctx.chave, ctx.tempoMaxMin, ctx.porcoes);
        if (cache) {
          ligar(cache.id);
          setStatusReceitas((s) => ({ ...s, [slot]: {} }));
          return null;
        }
      }

      // Para variar: evita títulos da mesma combinação e das outras receitas da semana.
      const mesmaCombinacao = e.receitas.filter((r) => r.chaveCombinacao === ctx.chave).map((r) => r.titulo);
      const daSemana = e.cardapio
        .map((r) => (r.receitaId ? e.receitas.find((x) => x.id === r.receitaId)?.titulo : undefined))
        .filter((t): t is string => !!t);
      const evitar = [...new Set([...mesmaCombinacao.reverse(), ...daSemana])].slice(0, 15);

      setStatusReceitas((s) => ({ ...s, [slot]: { carregando: true } }));
      try {
        const ia = await pedirReceita({
          proteina: ctx.proteina.nome,
          preparo: refeicao.preparoProteina,
          carboidrato: ctx.carbo.nome,
          variacao: refeicao.variacaoCarbo,
          porcoes: ctx.porcoes,
          tempoMaxMin: ctx.tempoMaxMin,
          observacaoDia: ctx.dia.observacao || undefined,
          restricoesGerais: e.config.restricoesGerais || undefined,
          evitarReceitas: evitar.length ? evitar : undefined,
        });
        const receita: Receita = {
          id: novoId("rec"),
          chaveCombinacao: ctx.chave,
          tempoMaxMin: ctx.tempoMaxMin,
          titulo: ia.titulo,
          tempoPreparoMin: ia.tempoPreparoMin,
          porcoes: ia.porcoes,
          ingredientes: ia.ingredientes,
          passos: ia.passos,
          dica: ia.dica || undefined,
          favorita: false,
        };
        // A chave de cache usa as porções pedidas (a IA pode arredondar diferente).
        receita.porcoes = ctx.porcoes;
        setEstado((atual) => ({
          ...atual,
          receitas: [...atual.receitas, receita],
          cardapio: atual.cardapio.map((r) =>
            r.dia === refeicao.dia && r.tipo === refeicao.tipo ? { ...r, receitaId: receita.id } : r,
          ),
        }));
        setStatusReceitas((s) => ({ ...s, [slot]: {} }));
        return null;
      } catch (err) {
        const erro = err instanceof ErroReceita ? err : new ErroReceita("Erro inesperado ao gerar a receita.", "erro");
        setStatusReceitas((s) => ({ ...s, [slot]: { erro: erro.message, codigoErro: erro.codigo } }));
        return erro.codigo;
      }
    },
    [contextoRefeicao],
  );

  const gerarReceitasDaSemana = useCallback(async () => {
    const e = estadoRef.current;
    const pendentes = e.cardapio.filter((r) => !r.receitaId || !e.receitas.some((x) => x.id === r.receitaId));
    if (pendentes.length === 0) return;
    setGerandoSemana(true);
    try {
      // Se a chave estiver ausente/inválida ou sem créditos, não adianta insistir nas outras.
      let abortar = false;
      await emParalelo(
        pendentes.map((r) => async () => {
          if (abortar) return;
          const codigo = await obterReceita(r);
          if (codigo && ERROS_FATAIS.has(codigo)) abortar = true;
        }),
        LIMITE_PARALELO,
      );
    } finally {
      setGerandoSemana(false);
    }
  }, [obterReceita]);

  const alternarFavorita = useCallback(
    (receitaId: string) =>
      set("receitas", (rs) => rs.map((r) => (r.id === receitaId ? { ...r, favorita: !r.favorita } : r))),
    [set],
  );

  const valor = useMemo<ContextoApp>(
    () => ({
      ...estado,
      carregado,
      statusReceitas,
      gerandoSemana,
      set,
      gerarNovoCardapio,
      sortear,
      atualizarRefeicao,
      obterReceita,
      gerarReceitasDaSemana,
      receitaDe,
      alternarFavorita,
    }),
    [
      estado,
      carregado,
      statusReceitas,
      gerandoSemana,
      set,
      gerarNovoCardapio,
      sortear,
      atualizarRefeicao,
      obterReceita,
      gerarReceitasDaSemana,
      receitaDe,
      alternarFavorita,
    ],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useApp(): ContextoApp {
  const ctx = useContext(Contexto);
  if (!ctx) throw new Error("useApp precisa estar dentro de <AppStateProvider>");
  return ctx;
}
