# 🍽️ Gerador de Cardápio Semanal

Resolve o "o que vou cozinhar hoje?" de quem come sempre as mesmas proteínas e carboidratos, mas quer
variedade na semana. O app combina proteínas (com formas de preparo) e carboidratos (com variações) num
cardápio semanal, gera uma receita com IA para cada refeição e monta a lista de compras da semana.

Feito para usar no celular, em português, sem login: os dados ficam no próprio navegador.

## Funcionalidades

- **Cadastro** de proteínas com preparos (ex.: patinho moído → almôndega, bolonhesa, kafta…) e de
  carboidratos com variações (ex.: arroz → branco, à grega…). Dá para ativar/desativar itens na semana,
  marcar preparos como rápidos e dizer com quais carboidratos cada preparo combina.
- **Configuração por dia**: cozinhar ou não, almoço e/ou jantar, tempo máximo de preparo e observação.
  O atalho **"Plantão"** limita o dia a 20 minutos.
- **Cardápio da semana** gerado automaticamente, sem repetir proteína em refeições seguidas, evitando
  combinações e preparos repetidos e distribuindo os itens de forma equilibrada.
- **Travar** uma refeição e regerar o resto, **sortear de novo** uma refeição ou editá-la à mão.
- **Receitas com IA** (Google Gemini) que respeitam o tempo máximo do dia e as restrições alimentares.
  Ficam em cache, e dá para pedir "outra receita" ou gerar as da semana inteira de uma vez.
- **Lista de compras** consolidada por seção do mercado, somando quantidades (g/kg, ml/l), com checkbox,
  "já tenho em casa" e botão para copiar como texto (WhatsApp, Notas).

## Stack

- [Next.js](https://nextjs.org) (App Router) + TypeScript + Tailwind CSS
- [Gemini API](https://ai.google.dev) via `@google/genai`, chamada só no servidor (`app/api/receita`)
- [zod](https://zod.dev) para validar dados e as respostas da IA
- [Vitest](https://vitest.dev) para os testes
- `localStorage` para guardar os dados (sem banco de dados, por enquanto)

## Como rodar

Pré-requisito: Node.js 20 ou mais novo.

```bash
git clone https://github.com/itsuandrade/GERADOR-DE-CARD-PIO.git
cd GERADOR-DE-CARD-PIO
npm install
cp .env.example .env.local
npm run dev
```

Abra http://localhost:3000.

### Chave da IA (opcional)

Sem chave, o app funciona normalmente (cadastro, cardápio e lista de compras). Só a geração de receitas
avisa que falta configurar.

1. Crie uma chave gratuita em https://aistudio.google.com/apikey.
2. Coloque a chave no `.env.local`:

   ```
   GEMINI_API_KEY=sua-chave
   GEMINI_MODEL=gemini-3.5-flash-lite
   ```

3. Reinicie o `npm run dev`.

| Variável | Obrigatória | Descrição |
| --- | --- | --- |
| `GEMINI_API_KEY` | só para gerar receitas | Chave da API do Gemini |
| `GEMINI_MODEL` | não | Padrão `gemini-3.5-flash-lite`. Use `gemini-3.8-flash` para receitas mais elaboradas |

A cota gratuita do Gemini tem limite de requisições por minuto. Se ele for atingido, o app avisa e para;
é só esperar um minuto e tentar de novo, porque as receitas já geradas ficam guardadas.

> O `.env.local` está no `.gitignore`. Nunca commite sua chave.

## Comandos

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção |
| `npm start` | Roda o build de produção |
| `npm run lint` | ESLint |
| `npm test` | Testes do gerador de cardápio e da lista de compras |

## Estrutura

```
app/
  page.tsx                 # Semana (cardápio)
  compras/page.tsx         # Lista de compras
  ingredientes/page.tsx    # Cadastro de proteínas e carboidratos
  config/page.tsx          # Configuração dos dias
  api/receita/route.ts     # Gera a receita com IA (servidor)
components/                # Interface (estado global em AppStateProvider.tsx)
lib/
  gerador.ts               # Algoritmo do cardápio (função pura)
  listaCompras.ts          # Consolidação da lista de compras (função pura)
  unidades.ts              # Conversão de unidades
  ia.ts                    # Integração com o Gemini
  storage.ts               # Persistência (localStorage)
  types.ts, schemas.ts, seeds.ts
tests/                     # Testes com Vitest
```

### Como o cardápio é gerado

`lib/gerador.ts` percorre as refeições da semana em ordem e dá uma pontuação a cada combinação possível.
Cada regra tem um peso bem maior que a seguinte, então uma regra mais importante sempre vence:

1. Refeições travadas e dias sem cozinhar são respeitados.
2. Não repetir a mesma proteína em refeições seguidas.
3. Não repetir a mesma combinação na semana.
4. Não repetir o mesmo preparo, enquanto houver preparos sobrando.
5. Priorizar os carboidratos que combinam com o preparo.
6. Distribuir proteínas e carboidratos de forma equilibrada.
7. Em dias com pouco tempo, preferir preparos rápidos; alternar as variações do carboidrato.

Quando não dá para cumprir uma regra (por exemplo, só uma proteína ativa), ela é relaxada e a geração
continua: o gerador nunca falha. Aceita uma `seed` para resultados reproduzíveis nos testes.

## Privacidade

Cadastro, cardápio, receitas e lista de compras ficam só no `localStorage` do seu navegador. Para gerar
uma receita, o servidor envia ao Gemini apenas a combinação da refeição, as porções, o tempo máximo, a
observação do dia e as restrições que você escreveu.

## Próximos passos

- Favoritos, histórico de semanas e "repetir uma semana que deu certo"
- Compartilhar o cardápio (imagem ou texto)
- Despensa: itens que sempre tem em casa saem da lista automaticamente
- Plano de *meal prep* da semana e macros estimados por porção
- Banco de dados e PWA instalável no celular

## Licença

[MIT](LICENSE): pode usar, modificar e distribuir, desde que mantenha o aviso de copyright.
