# Gerador de Cardápio Semanal

## Contexto
App pessoal para resolver o problema de "o que vou cozinhar hoje?". O usuário come sempre as mesmas
proteínas e carboidratos, mas quer **variedade** na semana. O app combina proteínas (com formas de preparo)
+ carboidratos (com variações) num cardápio semanal, usa IA para gerar uma receita para cada combinação
e monta a **lista de compras** da semana.

Usuário único, uso pessoal, em português (pt-BR). Prioridade: simples, rápido de usar no celular, sem login.
O usuário é médico com escala de plantões — dias com pouco tempo para cozinhar são comuns.

## Setup inicial (fazer antes de tudo)
1. Criar a chave gratuita da API do Gemini em https://aistudio.google.com/apikey.
2. Criar `.env.local` na raiz:
   ```
   GEMINI_API_KEY=...
   GEMINI_MODEL=gemini-3.5-flash-lite
   ```
3. Garantir que `.env.local` está no `.gitignore`. Criar também `.env.example` (sem a chave real) documentando as variáveis.
4. Se a chave não estiver configurada, o app deve funcionar normalmente (cardápio, cadastro) e mostrar
   um aviso amigável só ao tentar gerar receita.

## Stack
- **Next.js (App Router) + TypeScript + Tailwind CSS**
- **Persistência:** `localStorage` no MVP (sem banco). Encapsular em `lib/storage.ts` para trocar por banco depois.
- **IA:** API do Gemini (Google) via `@google/genai`, chamada **somente no servidor** (Route Handlers em `app/api/`).
  - Nunca expor a chave no client, nunca commitar `.env.local`.
  - Modelo padrão: `gemini-3.5-flash-lite` (cota gratuita, rápido); trocar para `gemini-3.8-flash` via `GEMINI_MODEL` se quiser mais qualidade (também tem cota gratuita).
  - A cota gratuita tem limite de requisições por minuto: tratar erro 429 com mensagem clara.
- Validação de dados com **zod** (inclusive das respostas da IA).
- Testes com **Vitest**. Deploy futuro: Vercel.

## Comandos
- `npm run dev` — servidor local (http://localhost:3000)
- `npm run build` / `npm run lint`
- `npm test` — testes do algoritmo de geração e da lista de compras

## Modelo de dados (`lib/types.ts`)
```ts
type DiaSemana = "seg" | "ter" | "qua" | "qui" | "sex" | "sab" | "dom";

type Proteina = {
  id: string;
  nome: string;             // "Patinho moído", "Peito de frango em bifes"
  preparos: string[];       // formas de preparo — principal fonte de variedade
  ativa: boolean;           // entra no sorteio desta semana?
};

type Carboidrato = {
  id: string;
  nome: string;             // "Macarrão", "Arroz", "Batata"
  variacoes: string[];      // Macarrão: ["molho branco", "molho vermelho"]
  ativo: boolean;
};

type Refeicao = {
  dia: DiaSemana;
  tipo: "almoco" | "jantar";
  proteinaId: string;
  preparoProteina?: string;
  carboidratoId: string;
  variacaoCarbo?: string;
  travada: boolean;         // se true, não muda ao regerar
  receitaId?: string;
};

type Receita = {
  id: string;
  chaveCombinacao: string;  // ex: "patinho-moido:almondega|macarrao:molho-vermelho" (para cache)
  titulo: string;
  tempoPreparoMin: number;
  porcoes: number;
  ingredientes: Ingrediente[];
  passos: string[];
  dica?: string;
  favorita: boolean;
};

type Ingrediente = {
  item: string;             // nome normalizado, ex: "cebola"
  quantidade: number | null;
  unidade: string;          // "g", "kg", "ml", "un", "xícara", "colher (sopa)", "a gosto"...
  categoria: CategoriaMercado; // para agrupar a lista de compras
};

type CategoriaMercado =
  | "carnes" | "hortifruti" | "laticinios" | "mercearia" | "temperos" | "congelados" | "outros";

type DiaConfig = {
  cozinhar: boolean;
  refeicoes: ("almoco" | "jantar")[];
  tempoMaxMin?: number;     // ex: 20 em dia de plantão
  observacao?: string;      // ex: "dia de plantão", "tenho mais tempo"
};

type Configuracoes = {
  dias: Record<DiaSemana, DiaConfig>;
  porcoes: number;
  restricoesGerais: string; // texto livre: "sem lactose", "pouco óleo"...
};

type ItemListaCompras = {
  item: string;
  quantidade: number | null;
  unidade: string;
  categoria: CategoriaMercado;
  usadoEm: string[];        // títulos das receitas
  marcado: boolean;         // checkbox no mercado
  jaTenhoEmCasa: boolean;
};
```

### Seeds iniciais
- **Patinho moído** — preparos: almôndega, escondidinho, bolonhesa, kafta, carne moída refogada
- **Peito de frango em bifes** — preparos: grelhado, à milanesa na airfryer, desfiado, ao curry, acebolado
- **Macarrão** — molho branco, molho vermelho
- **Arroz** — branco, à grega, refogado com legumes
- **Batata** — assada, purê, airfryer

Algumas combinações não fazem sentido culinário (ex: escondidinho já leva purê, então não combina com batata em purê;
bolonhesa pede macarrão). Permitir marcar **combinações incompatíveis** e/ou deixar a IA sugerir ajuste.
Implementação simples: `Proteina.preparos` pode ter `carbosSugeridos?: string[]` (opcional) — se definido, o gerador prioriza esses carbos.

## Funcionalidades
### MVP (fase 1)
1. **Cadastro** de proteínas (com preparos) e carboidratos (com variações). Ativar/desativar para a semana. CRUD completo dos preparos/variações.
2. **Configuração da semana por dia**: cozinhar ou não, quais refeições, **tempo máximo** e observação (ex: plantão).
   Atalho: marcar dia como "plantão" → preenche tempoMaxMin = 20 automaticamente (editável).
3. **Gerar cardápio** da semana.
4. **Travar** uma refeição (cadeado) e **regerar** o resto; trocar uma refeição individual ("🎲 sortear de novo").
   Permitir também editar manualmente proteína/preparo/carbo/variação de um card.
5. **Gerar receita com IA** para cada refeição, respeitando o tempo máximo do dia e as restrições.
6. **Cache de receitas** por `chaveCombinacao` + tempo máximo — não chamar a IA de novo para a mesma combinação,
   a menos que o usuário peça "outra receita".
7. Botão **"gerar receitas da semana inteira"** (em paralelo, limite de 3 simultâneas).
8. **Lista de compras** consolidada da semana:
   - Agrupar por categoria de mercado; somar quantidades do mesmo item quando a unidade for compatível
     (converter g↔kg, ml↔l; se incompatível, listar separado).
   - Mostrar em quais receitas o item é usado.
   - Checkbox para marcar no mercado; flag "já tenho em casa" (oculta da lista).
   - Botão para copiar a lista como texto (para colar no WhatsApp/Notas).
   - Lógica em `lib/listaCompras.ts` (função pura, com testes).

### Fase 2
- Favoritar receitas; histórico de semanas anteriores; "repetir uma semana que deu certo".
- Compartilhar/exportar cardápio (imagem ou texto para WhatsApp).
- Despensa: itens que sempre tem em casa (sal, óleo, alho...) excluídos automaticamente da lista.

### Fase 3
- **Modo meal prep**: a IA recebe o cardápio da semana inteira e gera um plano de preparo antecipado
  (ex: "domingo: cozinhar todo o arroz, temperar o frango de 3 refeições, porcionar o patinho"), com ordem
  de execução e instruções de armazenamento (geladeira x freezer, validade).
- **Macros estimados por porção** (kcal, proteína, carboidrato, gordura) retornados pela IA junto com a receita.
  Exibir sempre com o rótulo "estimativa" e somatório do dia/semana.
- Banco de dados (Supabase) + **PWA instalável** no celular (manifest, ícone, funcionamento offline do cardápio e da lista de compras).

## Algoritmo de geração (`lib/gerador.ts`) — função pura, testável
Regras de variedade, em ordem de prioridade:
1. Respeitar refeições **travadas** e dias marcados como "não cozinhar".
2. **Não repetir a mesma proteína em refeições consecutivas** (se houver ≥2 proteínas ativas).
3. **Não repetir a mesma combinação** proteína+preparo+carbo+variação na semana.
4. **Não repetir o mesmo preparo de proteína** na semana, se houver preparos suficientes.
5. Distribuir proteínas e carboidratos de forma **equilibrada** (contagem o mais uniforme possível).
6. Alternar variações de carboidrato quando o carbo se repete.
7. Priorizar `carbosSugeridos` do preparo quando definidos.
- Em dias com `tempoMaxMin` baixo, preferir preparos rápidos (opcional: campo `rapido?: boolean` por preparo).
- Aceitar `seed` opcional para resultados reproduzíveis nos testes.
- Se não for possível cumprir uma regra (poucos itens ativos), relaxar a de menor prioridade e seguir — nunca falhar.
- Testes: travadas preservadas, sem proteína repetida em sequência, preparos variados, distribuição equilibrada,
  caso com 1 proteína só, caso com 1 preparo só.

## Integração com IA
### `app/api/receita/route.ts`
- Entrada: proteína + preparo, carboidrato + variação, porções, **tempo máximo do dia**, observação do dia,
  restrições gerais, e opcionalmente "evitar estas receitas" (títulos já gerados, para variar).
- Prompt de sistema (pt-BR): chef de cozinha caseira brasileira; receitas práticas, ingredientes de supermercado comum,
  **respeitar rigorosamente o tempo máximo** quando informado (senão, até ~40 min), medidas em unidades que somem
  bem na lista de compras (g, ml, unidades; xícaras/colheres só para temperos e líquidos pequenos),
  temperos variados para evitar monotonia. Se a combinação não fizer sentido culinário, adaptar e explicar na `dica`.
- **Saída em JSON estruturado** compatível com `Receita` (usar `responseMimeType: "application/json"` + `responseJsonSchema` gerado do zod, e validar com zod).
  Ingredientes devem vir com `item` normalizado (minúsculo, singular), `quantidade` numérica, `unidade` e `categoria`.
  Se a validação falhar, tentar 1 vez de novo; depois retornar erro amigável.
- Fase 3: incluir campo opcional `macrosPorPorcao { kcal, proteinaG, carboidratoG, gorduraG }`.

### `app/api/meal-prep/route.ts` (fase 3)
- Entrada: todas as refeições + receitas da semana. Saída: plano de preparo estruturado (etapas, dia, tempo, armazenamento).

### Geral
- Tratar erros (sem chave, rate limit, timeout) com mensagens claras na UI.
- Não logar a chave nem o conteúdo completo das respostas em produção.

## UI
- Mobile-first. Navegação inferior com abas: **Semana** | **Compras** | **Ingredientes** | **Config**.
- Semana: grade de cards por dia/refeição. Card mostra proteína (preparo) + carbo (variação), badge de tempo
  (⏱ 20 min / "plantão"), cadeado, sortear, editar, "ver receita".
- Receita em drawer: tempo, porções, ingredientes, passos, dica, botão "outra receita", favoritar.
- Compras: lista por categoria, checkboxes, "já tenho", copiar como texto.
- Estados de loading (skeleton) enquanto a IA gera.

## Estrutura de pastas sugerida
```
app/
  page.tsx                 # cardápio da semana
  compras/page.tsx         # lista de compras
  ingredientes/page.tsx    # cadastro
  config/page.tsx          # configuração por dia
  api/receita/route.ts
  api/meal-prep/route.ts   # fase 3
components/
lib/
  types.ts  schemas.ts  storage.ts  seeds.ts
  gerador.ts  listaCompras.ts  unidades.ts  ia.ts
tests/
  gerador.test.ts  listaCompras.test.ts
```

## Convenções
- Código e nomes de domínio em português (proteina, carboidrato, receita); termos técnicos podem ficar em inglês.
- Textos da UI em pt-BR.
- Componentes pequenos; lógica de negócio fora dos componentes (em `lib/`).
- Antes de concluir uma tarefa: rodar `npm run lint` e `npm test`.
- Implementar por fases; não começar a fase 2 sem a fase 1 funcionando.

## Ordem de implementação (fase 1)
1. Criar o projeto Next.js com TypeScript + Tailwind nesta pasta (preservando este CLAUDE.md); `.env.example` e `.gitignore`.
2. `types.ts`, `schemas.ts`, `seeds.ts`, `storage.ts`.
3. `gerador.ts` + testes.
4. Telas: Ingredientes, Config (por dia, com atalho de plantão), Semana.
5. Integração com IA (receita) + cache.
6. `unidades.ts` + `listaCompras.ts` + testes; tela de Compras.
