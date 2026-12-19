# Gemas locais — como pesquisar uma cidade nova

Pedidos chegam como issues no GitHub (JPF20/around.me) com o título `Gemas: <cidade> (<país>)`,
abertas pelo botão "★ pedir gemas locais" da app.

## O que conta como gema
- Sítios onde os locais comem: tascas, osterias, tabernas, casas de pasto, cervejarias, pastelarias antigas.
- Comida que mostra a cultura do sítio (pratos regionais), não cozinha internacional.
- Nada de cadeias, nem de sítios que vivem só de turistas.

## Fontes (cruzar pelo menos duas por sítio quando possível)
- Imprensa e guias locais da cidade (jornais, revistas de comida, blogues de quem lá vive).
- Discussões de locais (Reddit da cidade/país, fóruns) — lidas através da pesquisa web.
- Guias reconhecidos (Fodor's, Michelin Bib Gourmand, Slow Food Osterie d'Italia, Gambero Rosso, etc.).
- Nunca inventar: cada sítio tem de ter fonte com link.

## Quantos
6 a 12 sítios por cidade, com variedade (almoço barato, jantar, pastelaria/café, petiscos).

## Formato (src/picks.js)
- Acrescentar a cidade a `CITIES` com `{ lat, lon, km }` (km = raio da cidade, 5–12).
- Para cada sítio, uma entrada em `PICKS`:
  `{ id, city, name, match: [nomes como aparecem no mapa, em minúsculas e sem acentos], address,
     dishes: [ids de pratos da região em src/dishes_world.js quando houver], note: { en, pt }, sources: [{ label, url }] }`
- Notas curtas, nas nossas palavras (nunca copiar texto das fontes), em inglês e português europeu.
- Se a região não tiver pratos em `src/dishes_world.js`, acrescentar a região com 4–8 pratos típicos.

## Fechar o pedido
1. `node --test tests/*.test.js` e `python3 -m pytest tests/` têm de passar.
2. Commit e push para `main` e `gh-pages`.
3. Comentar na issue a lista dos sítios (nome — uma linha) e fechá-la.
