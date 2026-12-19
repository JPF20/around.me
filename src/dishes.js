// Typical dishes by region of Portugal, and a free Google Maps search for each.
// q = what to search for in Google Maps.
export const REGIONS = {
  alentejo: { en: 'Alentejo', pt: 'Alentejo', dishes: [
    { id: 'migas', name: 'Migas', q: 'migas', en: 'Fried bread crumbs with garlic and pork — the Alentejo in one plate.', pt: 'Pão frito com alho e carne de porco — o Alentejo num prato.' },
    { id: 'acorda', name: 'Açorda alentejana', q: 'açorda alentejana', en: 'Bread soup with garlic, coriander, olive oil and a poached egg.', pt: 'Sopa de pão com alho, coentros, azeite e ovo escalfado.' },
    { id: 'porco-alentejana', name: 'Carne de porco à alentejana', q: 'carne de porco à alentejana', en: 'Pork with clams and fried potatoes.', pt: 'Porco com amêijoas e batata frita.' },
    { id: 'porco-preto', name: 'Porco preto', q: 'porco preto secretos plumas', en: 'Black Iberian pork, grilled: secretos, plumas, presas.', pt: 'Porco preto grelhado: secretos, plumas, presas.' },
    { id: 'sopa-cacao', name: 'Sopa de cação', q: 'sopa de cação', en: 'Dogfish soup with bread, garlic and vinegar.', pt: 'Sopa de cação com pão, alho e vinagre.' },
    { id: 'ensopado', name: 'Ensopado de borrego', q: 'ensopado de borrego', en: 'Lamb stew served over slices of bread.', pt: 'Borrego guisado servido sobre fatias de pão.' },
    { id: 'gaspacho', name: 'Gaspacho alentejano', q: 'gaspacho alentejano', en: 'Cold summer soup of tomato, cucumber, pepper and bread.', pt: 'Sopa fria de verão: tomate, pepino, pimento e pão.' },
    { id: 'sericaia', name: 'Sericaia', q: 'sericaia', en: 'Baked egg-and-cinnamon pudding, with Elvas plums.', pt: 'Doce de ovos e canela no forno, com ameixa de Elvas.' },
  ] },
  lisboa: { en: 'Lisbon', pt: 'Lisboa', dishes: [
    { id: 'sardinhas', name: 'Sardinhas assadas', q: 'sardinhas assadas', en: 'Grilled sardines on bread — best in June.', pt: 'Sardinhas assadas no pão — melhores em junho.' },
    { id: 'bras', name: 'Bacalhau à Brás', q: 'bacalhau à brás', en: 'Salt cod with matchstick potatoes, egg and olives.', pt: 'Bacalhau com batata palha, ovo e azeitonas.' },
    { id: 'bulhao-pato', name: 'Amêijoas à Bulhão Pato', q: 'amêijoas à bulhão pato', en: 'Clams in olive oil, garlic, coriander and lemon.', pt: 'Amêijoas em azeite, alho, coentros e limão.' },
    { id: 'bifana', name: 'Bifana', q: 'bifana', en: 'Garlicky pork in a bread roll, eaten standing at the counter.', pt: 'Porco com alho no pão, comido ao balcão.' },
    { id: 'prego', name: 'Prego', q: 'prego no pão', en: 'Thin steak in a roll, often to close a meal.', pt: 'Bife fino no pão, muitas vezes a fechar a refeição.' },
    { id: 'caracois', name: 'Caracóis', q: 'caracóis', en: 'Small snails in a herby broth, with a cold beer — summer.', pt: 'Caracóis em caldo de ervas, com uma imperial — no verão.' },
    { id: 'peixinhos', name: 'Peixinhos da horta', q: 'peixinhos da horta', en: 'Green beans fried in batter — the ancestor of tempura.', pt: 'Feijão-verde frito em polme — o avô da tempura.' },
    { id: 'nata', name: 'Pastel de nata', q: 'pastel de nata', en: 'Custard tart with flaky pastry, warm, with cinnamon.', pt: 'Pastel de massa folhada e creme, quente, com canela.' },
  ] },
  norte: { en: 'North', pt: 'Norte', dishes: [
    { id: 'francesinha', name: 'Francesinha', q: 'francesinha', en: 'Porto’s meat-filled sandwich under melted cheese and beer sauce.', pt: 'A sanduíche do Porto, com carnes, queijo derretido e molho.' },
    { id: 'tripas', name: 'Tripas à moda do Porto', q: 'tripas à moda do porto', en: 'Tripe and white bean stew — why people from Porto are “tripeiros”.', pt: 'Dobrada com feijão branco — daí os “tripeiros”.' },
    { id: 'caldo-verde', name: 'Caldo verde', q: 'caldo verde', en: 'Kale and potato soup with a slice of chouriço.', pt: 'Sopa de couve e batata com rodela de chouriço.' },
    { id: 'gomes-sa', name: 'Bacalhau à Gomes de Sá', q: 'bacalhau à gomes de sá', en: 'Salt cod baked with potato, onion, egg and olives.', pt: 'Bacalhau no forno com batata, cebola, ovo e azeitonas.' },
    { id: 'rojoes', name: 'Rojões à minhota', q: 'rojões à minhota', en: 'Fried pork chunks with chestnuts and potatoes.', pt: 'Rojões de porco com castanhas e batatas.' },
    { id: 'sarrabulho', name: 'Arroz de sarrabulho', q: 'arroz de sarrabulho', en: 'Rich rice with pork and blood — winter food.', pt: 'Arroz de porco e sangue — comida de inverno.' },
    { id: 'polvo', name: 'Polvo à lagareiro', q: 'polvo à lagareiro', en: 'Roasted octopus with punched potatoes and lots of olive oil.', pt: 'Polvo assado com batata a murro e muito azeite.' },
  ] },
  centro: { en: 'Centre', pt: 'Centro', dishes: [
    { id: 'leitao', name: 'Leitão da Bairrada', q: 'leitão', en: 'Spit-roast suckling pig with crackling skin and peppery sauce.', pt: 'Leitão assado no espeto, pele estaladiça e molho de pimenta.' },
    { id: 'chanfana', name: 'Chanfana', q: 'chanfana', en: 'Goat slow-cooked in red wine in a clay pot.', pt: 'Cabra cozinhada lentamente em vinho tinto, em barro.' },
    { id: 'queijo-serra', name: 'Queijo da Serra', q: 'queijo da serra', en: 'Soft sheep’s cheese from Serra da Estrela, eaten with a spoon.', pt: 'Queijo de ovelha amanteigado, da Serra da Estrela, à colher.' },
    { id: 'ovos-moles', name: 'Ovos moles', q: 'ovos moles', en: 'Aveiro’s egg-yolk sweet in thin wafer shells.', pt: 'Doce de gema de Aveiro em hóstia.' },
    { id: 'tentugal', name: 'Pastéis de Tentúgal', q: 'pastéis de tentúgal', en: 'Paper-thin pastry filled with egg cream.', pt: 'Massa finíssima recheada de doce de ovos.' },
    { id: 'caldeirada', name: 'Caldeirada', q: 'caldeirada de peixe', en: 'Fishermen’s stew of several fish, potato and tomato.', pt: 'Guisado de vários peixes, batata e tomate.' },
  ] },
  algarve: { en: 'Algarve', pt: 'Algarve', dishes: [
    { id: 'cataplana', name: 'Cataplana', q: 'cataplana', en: 'Seafood or pork with clams, steamed in a copper clam-shaped pan.', pt: 'Marisco ou porco com amêijoas, na cataplana de cobre.' },
    { id: 'sardinhas-portimao', name: 'Sardinhas assadas', q: 'sardinhas assadas', en: 'Grilled sardines — Portimão is their home.', pt: 'Sardinhas assadas — Portimão é a casa delas.' },
    { id: 'polvo-algarve', name: 'Polvo', q: 'polvo', en: 'Octopus, in rice, salad or grilled — Santa Luzia is the capital.', pt: 'Polvo em arroz, salada ou grelhado — Santa Luzia é a capital.' },
    { id: 'xerem', name: 'Xerém', q: 'xerém', en: 'Corn porridge with clams or pork.', pt: 'Papas de milho com amêijoas ou carne.' },
    { id: 'conquilhas', name: 'Conquilhas', q: 'conquilhas', en: 'Tiny clams with garlic and coriander.', pt: 'Conquilhas com alho e coentros.' },
    { id: 'doce-fino', name: 'Doce fino', q: 'doce fino algarve', en: 'Almond-paste sweets shaped like fruit.', pt: 'Doces de massapão em forma de fruta.' },
  ] },
  madeira: { en: 'Madeira', pt: 'Madeira', dishes: [
    { id: 'espetada', name: 'Espetada', q: 'espetada madeirense', en: 'Beef on a bay-laurel skewer over embers.', pt: 'Carne de vaca em espeto de loureiro, na brasa.' },
    { id: 'bolo-caco', name: 'Bolo do caco', q: 'bolo do caco', en: 'Flat bread with garlic butter.', pt: 'Pão achatado com manteiga de alho.' },
    { id: 'espada', name: 'Peixe-espada preto', q: 'peixe espada preto', en: 'Black scabbardfish, often with banana.', pt: 'Peixe-espada preto, muitas vezes com banana.' },
    { id: 'lapas-madeira', name: 'Lapas', q: 'lapas', en: 'Grilled limpets with garlic butter and lemon.', pt: 'Lapas grelhadas com manteiga de alho e limão.' },
    { id: 'milho-frito', name: 'Milho frito', q: 'milho frito', en: 'Fried cubes of herby cornmeal.', pt: 'Cubos de milho frito com ervas.' },
    { id: 'poncha', name: 'Poncha', q: 'poncha', en: 'Sugar-cane rum, honey and lemon.', pt: 'Aguardente de cana, mel e limão.' },
  ] },
  acores: { en: 'Azores', pt: 'Açores', dishes: [
    { id: 'cozido-furnas', name: 'Cozido das Furnas', q: 'cozido das furnas', en: 'Meat-and-vegetable stew cooked in volcanic ground.', pt: 'Cozido feito no calor vulcânico da terra.' },
    { id: 'alcatra', name: 'Alcatra', q: 'alcatra terceira', en: 'Terceira’s beef pot-roast in wine and spices.', pt: 'Carne da Terceira assada em vinho e especiarias.' },
    { id: 'lapas-acores', name: 'Lapas', q: 'lapas', en: 'Grilled limpets in garlic butter.', pt: 'Lapas grelhadas com manteiga de alho.' },
    { id: 'queijo-sjorge', name: 'Queijo de São Jorge', q: 'queijo são jorge', en: 'Sharp aged cow’s cheese.', pt: 'Queijo de vaca curado e picante.' },
    { id: 'bolo-levedo', name: 'Bolo lêvedo', q: 'bolo lêvedo', en: 'Slightly sweet, soft muffin-bread.', pt: 'Pão doce e fofo.' },
    { id: 'ananas', name: 'Ananás dos Açores', q: 'ananás açores', en: 'Small, intense pineapples grown in greenhouses.', pt: 'Ananás pequenos e intensos, de estufa.' },
  ] },
};

/** Rough region of Portugal for a position (null outside Portugal). */
export function regionOf({ lat, lon }) {
  if (lon < -24 && lat > 36.5 && lat < 40) return 'acores';
  if (lat > 32.3 && lat < 33.3 && lon > -17.5 && lon < -15.8) return 'madeira';
  if (lat < 36.9 || lat > 42.2 || lon < -9.6 || lon > -6.1) return null;
  if (lat < 37.45) return 'algarve';
  if (lat >= 38.4 && lat <= 39.05 && lon < -8.75) return 'lisboa';
  if (lat < 39.5 && lon >= -8.75) return 'alentejo';
  if (lat < 40.9) return 'centro';
  return 'norte';
}

export const dishesFor = (region) => REGIONS[region]?.dishes ?? [];
export const findDish = (id) => Object.values(REGIONS).flatMap((r) => r.dishes).find((d) => d.id === id);

/** A Google Maps search around you — free, and shows Google's own stars and reviews. */
export const mapsSearch = (q, { lat, lon }) =>
  `https://www.google.com/maps/search/${encodeURIComponent(q).replace(/%20/g, '+')}/@${lat},${lon},16z`;
