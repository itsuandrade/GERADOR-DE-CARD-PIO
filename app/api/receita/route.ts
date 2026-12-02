import { ErroIA, gerarReceita } from "@/lib/ia";
import { pedidoReceitaSchema } from "@/lib/schemas";

export const maxDuration = 120;

export async function POST(request: Request) {
  let corpo: unknown;
  try {
    corpo = await request.json();
  } catch {
    return Response.json({ erro: "Corpo da requisição inválido.", codigo: "pedido_invalido" }, { status: 400 });
  }

  const pedido = pedidoReceitaSchema.safeParse(corpo);
  if (!pedido.success) {
    return Response.json({ erro: "Dados da refeição inválidos.", codigo: "pedido_invalido" }, { status: 400 });
  }

  try {
    const receita = await gerarReceita(pedido.data);
    return Response.json({ receita });
  } catch (e) {
    if (e instanceof ErroIA) {
      if (e.codigo !== "sem_chave") console.warn(`[api/receita] ${e.codigo}`);
      return Response.json({ erro: e.message, codigo: e.codigo }, { status: e.status });
    }
    console.error("[api/receita] erro inesperado");
    return Response.json({ erro: "Erro inesperado ao gerar a receita.", codigo: "erro" }, { status: 500 });
  }
}
