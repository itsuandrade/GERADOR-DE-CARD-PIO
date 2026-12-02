# Cardápio da Semana

App pessoal que monta o cardápio semanal combinando proteínas (com formas de preparo) e carboidratos
(com variações), gera receitas com IA e consolida a lista de compras. Detalhes do projeto em `CLAUDE.md`.

## Rodar

```bash
npm install
cp .env.example .env.local   # e coloque sua GEMINI_API_KEY (grátis em aistudio.google.com/apikey)
npm run dev                  # http://localhost:3000
```

Sem a chave, o app funciona normalmente (cadastro, cardápio, lista); só a geração de receitas avisa que falta configurar.

## Comandos

- `npm run dev` — servidor local
- `npm run build` — build de produção
- `npm run lint` — ESLint
- `npm test` — testes (Vitest) do gerador e da lista de compras

## Estrutura

- `lib/gerador.ts` — algoritmo de geração (função pura, com seed)
- `lib/listaCompras.ts`, `lib/unidades.ts` — consolidação da lista de compras
- `lib/ia.ts` + `app/api/receita/route.ts` — geração de receitas (somente no servidor)
- `lib/storage.ts` — persistência em localStorage
- `components/AppStateProvider.tsx` — estado global, cache de receitas e geração em paralelo
