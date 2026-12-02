import type { PedidoReceita, ReceitaIA } from "./schemas";

export class ErroReceita extends Error {
  constructor(
    mensagem: string,
    public codigo: string,
  ) {
    super(mensagem);
  }
}

/** Chama a rota do servidor que gera a receita com IA (client-side). */
export async function pedirReceita(pedido: PedidoReceita): Promise<ReceitaIA> {
  let resposta: Response;
  try {
    resposta = await fetch("/api/receita", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(pedido),
    });
  } catch {
    throw new ErroReceita("Sem conexão com o servidor. Verifique a internet.", "conexao");
  }
  const dados = (await resposta.json().catch(() => null)) as { receita?: ReceitaIA; erro?: string; codigo?: string } | null;
  if (!resposta.ok || !dados?.receita) {
    throw new ErroReceita(dados?.erro ?? "Não foi possível gerar a receita.", dados?.codigo ?? "erro");
  }
  return dados.receita;
}
