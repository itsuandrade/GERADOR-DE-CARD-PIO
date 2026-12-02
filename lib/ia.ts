/**
 * Integração com a API do Gemini (Google). Usar SOMENTE no servidor (Route Handlers):
 * a chave vem de process.env e nunca deve ir para o client.
 */
import { ApiError, FinishReason, GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { receitaIASchema, receitaIAValidaSchema, type PedidoReceita, type ReceitaIA } from "./schemas";

/** Modelo estável com cota gratuita na API do Gemini. Trocar via GEMINI_MODEL. */
export const MODELO_PADRAO = "gemini-3.5-flash-lite";

export class ErroIA extends Error {
  constructor(
    public codigo: "sem_chave" | "chave_invalida" | "limite" | "timeout" | "conexao" | "invalida" | "recusada" | "erro",
    mensagem: string,
    public status: number,
  ) {
    super(mensagem);
  }
}

export function iaConfigurada(): boolean {
  return !!process.env.GEMINI_API_KEY?.trim();
}

const SISTEMA = `Você é um chef de cozinha caseira brasileira que cria receitas para o dia a dia de uma pessoa ocupada.

Regras:
- Receitas práticas, com ingredientes de supermercado comum no Brasil.
- Respeite RIGOROSAMENTE o tempo máximo de preparo quando informado (tempo total, do início ao prato pronto). Se não houver tempo máximo, mantenha em até ~40 minutos.
- O campo tempoPreparoMin deve ser realista e nunca passar do tempo máximo informado.
- Medidas que somem bem numa lista de compras: use "g", "ml" ou "un" para a maioria dos ingredientes. Use "colher (sopa)", "colher (chá)" ou "xícara" só para temperos e líquidos em pequena quantidade. Para sal, pimenta e similares pode usar quantidade null com unidade "a gosto".
- Cada ingrediente: "item" normalizado (minúsculo, singular, sem marca, ex.: "cebola", "alho", "peito de frango", "creme de leite"), "quantidade" numérica (ou null), "unidade" e "categoria" de mercado.
- As quantidades devem corresponder ao número de porções pedido.
- Varie os temperos e técnicas para evitar monotonia ao longo da semana.
- Passos curtos, objetivos, um passo por item da lista, sem prefixo de número.
- Se a combinação pedida não fizer sentido culinário, adapte (ex.: troque a forma de servir o carboidrato) e explique a adaptação no campo "dica". Caso contrário, use "dica" para uma dica útil curta (pode ser de aproveitamento ou armazenamento).
- Tudo em português do Brasil.`;

/** JSON Schema da resposta, gerado a partir do zod (sem o campo $schema, que a API não precisa). */
const SCHEMA_RESPOSTA = (() => {
  const { $schema: _ignorado, ...schema } = z.toJSONSchema(receitaIASchema) as Record<string, unknown>;
  void _ignorado;
  return schema;
})();

function montarPedido(p: PedidoReceita): string {
  const linhas = [
    `Crie uma receita para ${p.porcoes} ${p.porcoes === 1 ? "porção" : "porções"}.`,
    `Proteína: ${p.proteina}${p.preparo ? ` — preparo: ${p.preparo}` : ""}.`,
    `Acompanhamento (carboidrato): ${p.carboidrato}${p.variacao ? ` — ${p.variacao}` : ""}.`,
    p.tempoMaxMin
      ? `Tempo máximo de preparo: ${p.tempoMaxMin} minutos (obrigatório).`
      : "Sem tempo máximo definido (até ~40 minutos).",
  ];
  if (p.observacaoDia) linhas.push(`Observação do dia: ${p.observacaoDia}.`);
  if (p.restricoesGerais?.trim()) linhas.push(`Restrições alimentares/preferências: ${p.restricoesGerais.trim()}.`);
  if (p.evitarReceitas?.length) {
    linhas.push(`Crie algo diferente destas receitas já geradas: ${p.evitarReceitas.map((t) => `"${t}"`).join(", ")}.`);
  }
  return linhas.join("\n");
}

function normalizarReceita(r: ReceitaIA): ReceitaIA {
  return {
    ...r,
    titulo: r.titulo.trim(),
    ingredientes: r.ingredientes.map((i) => ({
      ...i,
      item: i.item.trim().toLowerCase(),
      unidade: i.unidade.trim(),
      quantidade: i.quantidade !== null && i.quantidade <= 0 ? null : i.quantidade,
    })),
    passos: r.passos.map((s) => s.trim()).filter(Boolean),
    dica: r.dica.trim(),
  };
}

let cliente: GoogleGenAI | undefined;
function obterCliente(): GoogleGenAI {
  cliente ??= new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: { timeout: 90_000, retryOptions: { attempts: 3 } },
  });
  return cliente;
}

async function chamarModelo(pedido: PedidoReceita): Promise<ReceitaIA | null> {
  const resposta = await obterCliente().models.generateContent({
    model: process.env.GEMINI_MODEL?.trim() || MODELO_PADRAO,
    contents: montarPedido(pedido),
    config: {
      systemInstruction: SISTEMA,
      responseMimeType: "application/json",
      responseJsonSchema: SCHEMA_RESPOSTA,
      maxOutputTokens: 8192,
    },
  });

  const motivo = resposta.candidates?.[0]?.finishReason;
  if (resposta.promptFeedback?.blockReason || motivo === FinishReason.SAFETY || motivo === FinishReason.PROHIBITED_CONTENT) {
    throw new ErroIA("recusada", "A IA não conseguiu gerar essa receita. Tente outra combinação.", 422);
  }

  const texto = resposta.text;
  if (!texto) return null;
  let json: unknown;
  try {
    json = JSON.parse(texto);
  } catch {
    return null; // JSON truncado ou malformado → nova tentativa
  }
  const bruta = receitaIASchema.safeParse(json);
  if (!bruta.success) return null;
  const valida = receitaIAValidaSchema.safeParse(normalizarReceita(bruta.data));
  if (!valida.success) return null;
  // Garante o limite de tempo mesmo que o modelo extrapole um pouco.
  if (pedido.tempoMaxMin && valida.data.tempoPreparoMin > pedido.tempoMaxMin * 1.25) return null;
  return valida.data;
}

function ehTimeout(e: unknown): boolean {
  return e instanceof Error && (e.name === "AbortError" || e.name === "TimeoutError" || /timed? ?out/i.test(e.message));
}

export async function gerarReceita(pedido: PedidoReceita): Promise<ReceitaIA> {
  if (!iaConfigurada()) {
    throw new ErroIA(
      "sem_chave",
      "A geração de receitas ainda não está configurada: falta a GEMINI_API_KEY no arquivo .env.local.",
      503,
    );
  }

  try {
    // Até 2 tentativas: se a resposta vier inválida, tenta mais uma vez.
    for (let tentativa = 0; tentativa < 2; tentativa++) {
      const receita = await chamarModelo(pedido);
      if (receita) return receita;
    }
    throw new ErroIA("invalida", "A IA devolveu uma receita incompleta. Tente de novo.", 502);
  } catch (e) {
    if (e instanceof ErroIA) throw e;
    if (e instanceof ApiError) {
      const chaveRuim = /api[_ ]?key/i.test(e.message);
      if (e.status === 401 || e.status === 403 || (e.status === 400 && chaveRuim)) {
        throw new ErroIA("chave_invalida", "A chave da API foi recusada. Confira a GEMINI_API_KEY.", 401);
      }
      if (e.status === 429) {
        throw new ErroIA(
          "limite",
          "Limite da cota gratuita do Gemini atingido. Espere um minuto e tente de novo (gere menos receitas de uma vez).",
          429,
        );
      }
      if (e.status === 400) throw new ErroIA("erro", "A IA recusou o pedido (requisição inválida).", 400);
      throw new ErroIA("erro", "A IA está instável ou sobrecarregada no momento. Tente de novo em instantes.", 502);
    }
    if (ehTimeout(e)) throw new ErroIA("timeout", "A IA demorou demais para responder. Tente de novo.", 504);
    if (e instanceof TypeError) throw new ErroIA("conexao", "Não foi possível conectar à IA. Verifique a internet.", 502);
    throw new ErroIA("erro", "Erro inesperado ao gerar a receita.", 500);
  }
}
