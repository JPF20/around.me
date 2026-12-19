import { WORLD, regionByCode } from './dishes_world.js';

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

// ---- other countries (by ISO code), for travellers
Object.assign(REGIONS, {
  ES: { en: 'Spain', pt: 'Espanha', dishes: [
    { id: 'es-tortilla', name: 'Tortilla de patatas', q: 'tortilla de patatas', en: 'Thick potato-and-egg omelette, often with onion.', pt: 'Omelete grossa de batata e ovo, muitas vezes com cebola.' },
    { id: 'es-paella', name: 'Paella', q: 'paella', en: 'Rice from Valencia cooked in a wide pan — best at lunch.', pt: 'Arroz valenciano feito em tacho largo — melhor ao almoço.' },
    { id: 'es-jamon', name: 'Jamón ibérico', q: 'jamón ibérico', en: 'Cured ham from black Iberian pigs, cut thin by hand.', pt: 'Presunto de porco preto ibérico, cortado fino à mão.' },
    { id: 'es-pulpo', name: 'Pulpo a la gallega', q: 'pulpo a la gallega', en: 'Octopus with paprika and olive oil, Galician style.', pt: 'Polvo com pimentão e azeite, à galega.' },
    { id: 'es-croquetas', name: 'Croquetas', q: 'croquetas', en: 'Creamy croquettes, often of ham.', pt: 'Croquetes cremosos, muitas vezes de presunto.' },
    { id: 'es-salmorejo', name: 'Salmorejo / gazpacho', q: 'salmorejo', en: 'Cold tomato soups of Andalusia.', pt: 'Sopas frias de tomate da Andaluzia.' },
    { id: 'es-pintxos', name: 'Pintxos', q: 'pintxos', en: 'Basque bar snacks on bread, eaten standing.', pt: 'Petiscos bascos em pão, comidos ao balcão.' },
    { id: 'es-churros', name: 'Churros con chocolate', q: 'churros con chocolate', en: 'Fried dough dipped in thick hot chocolate.', pt: 'Churros molhados em chocolate quente espesso.' },
  ] },
  IT: { en: 'Italy', pt: 'Itália', dishes: [
    { id: 'it-pizza', name: 'Pizza napoletana', q: 'pizza napoletana', en: 'Soft, blistered wood-fired pizza from Naples.', pt: 'Pizza de forno a lenha, fofa e tostada, de Nápoles.' },
    { id: 'it-carbonara', name: 'Carbonara', q: 'carbonara', en: 'Roman pasta with egg, pecorino, guanciale and pepper — no cream.', pt: 'Massa romana com ovo, pecorino, guanciale e pimenta — sem natas.' },
    { id: 'it-cacio', name: 'Cacio e pepe', q: 'cacio e pepe', en: 'Roman pasta with pecorino and black pepper.', pt: 'Massa romana com pecorino e pimenta preta.' },
    { id: 'it-risotto', name: 'Risotto alla milanese', q: 'risotto alla milanese', en: 'Saffron risotto from Milan.', pt: 'Risoto de açafrão de Milão.' },
    { id: 'it-ragu', name: 'Tagliatelle al ragù', q: 'tagliatelle al ragù', en: 'Bologna’s slow meat sauce on fresh egg pasta.', pt: 'O ragu lento de Bolonha em massa fresca de ovo.' },
    { id: 'it-arancini', name: 'Arancini', q: 'arancini', en: 'Fried Sicilian rice balls with a filling.', pt: 'Bolinhos de arroz recheados, fritos, da Sicília.' },
    { id: 'it-fiorentina', name: 'Bistecca alla fiorentina', q: 'bistecca alla fiorentina', en: 'Thick T-bone steak, grilled rare, from Florence.', pt: 'Bife do lombo alto, mal passado, de Florença.' },
    { id: 'it-gelato', name: 'Gelato', q: 'gelateria artigianale', en: 'Look for muted colours and metal tubs — a sign of real gelato.', pt: 'Procura cores discretas e cubas tapadas — sinal de gelado a sério.' },
  ] },
  FR: { en: 'France', pt: 'França', dishes: [
    { id: 'fr-bourguignon', name: 'Bœuf bourguignon', q: 'boeuf bourguignon', en: 'Beef slow-braised in Burgundy red wine.', pt: 'Vaca estufada lentamente em vinho tinto da Borgonha.' },
    { id: 'fr-coq', name: 'Coq au vin', q: 'coq au vin', en: 'Chicken braised in wine with mushrooms and bacon.', pt: 'Frango estufado em vinho com cogumelos e bacon.' },
    { id: 'fr-steak', name: 'Steak frites', q: 'steak frites bistrot', en: 'Bistro steak and chips.', pt: 'Bife com batatas fritas de bistrô.' },
    { id: 'fr-cassoulet', name: 'Cassoulet', q: 'cassoulet', en: 'White beans baked with sausage and duck, from the south-west.', pt: 'Feijão branco no forno com salsicha e pato, do sudoeste.' },
    { id: 'fr-bouillabaisse', name: 'Bouillabaisse', q: 'bouillabaisse', en: 'Marseille fish stew with rouille.', pt: 'Sopa de peixe de Marselha com rouille.' },
    { id: 'fr-crepes', name: 'Crêpes & galettes', q: 'crêperie', en: 'Sweet crêpes and buckwheat galettes from Brittany.', pt: 'Crepes doces e galettes de trigo-sarraceno da Bretanha.' },
    { id: 'fr-croissant', name: 'Croissant', q: 'boulangerie artisanale', en: 'Buttery morning pastry — from a real boulangerie.', pt: 'Pastelaria de manteiga da manhã — de uma boulangerie a sério.' },
  ] },
  GR: { en: 'Greece', pt: 'Grécia', dishes: [
    { id: 'gr-moussaka', name: 'Moussaka', q: 'moussaka', en: 'Baked layers of aubergine, minced meat and béchamel.', pt: 'Camadas de beringela, carne picada e bechamel no forno.' },
    { id: 'gr-souvlaki', name: 'Souvlaki / gyros', q: 'souvlaki', en: 'Grilled skewers or sliced meat in pita.', pt: 'Espetadas grelhadas ou carne fatiada em pita.' },
    { id: 'gr-horiatiki', name: 'Horiatiki', q: 'greek salad horiatiki', en: 'Village salad of tomato, cucumber, olives and feta.', pt: 'Salada de tomate, pepino, azeitonas e feta.' },
    { id: 'gr-spanakopita', name: 'Spanakopita', q: 'spanakopita', en: 'Spinach and feta filo pie.', pt: 'Tarte de massa filo com espinafres e feta.' },
    { id: 'gr-kleftiko', name: 'Kleftiko', q: 'kleftiko', en: 'Lamb slow-baked in paper with garlic and lemon.', pt: 'Borrego assado lentamente em papel, com alho e limão.' },
    { id: 'gr-loukoumades', name: 'Loukoumades', q: 'loukoumades', en: 'Fried dough balls with honey.', pt: 'Bolinhas fritas com mel.' },
  ] },
  DE: { en: 'Germany', pt: 'Alemanha', dishes: [
    { id: 'de-currywurst', name: 'Currywurst', q: 'currywurst', en: 'Sausage with curry ketchup — Berlin street food.', pt: 'Salsicha com ketchup de caril — comida de rua de Berlim.' },
    { id: 'de-haxe', name: 'Schweinshaxe', q: 'schweinshaxe', en: 'Roast pork knuckle with crackling, Bavarian.', pt: 'Joelho de porco assado, estaladiço, da Baviera.' },
    { id: 'de-spaetzle', name: 'Käsespätzle', q: 'käsespätzle', en: 'Soft egg noodles with melted cheese and onions, Swabian.', pt: 'Massa de ovo fofa com queijo derretido e cebola, da Suábia.' },
    { id: 'de-brezel', name: 'Brezel', q: 'bäckerei brezel', en: 'Pretzel — with butter, for breakfast.', pt: 'Pretzel — com manteiga, ao pequeno-almoço.' },
    { id: 'de-sauerbraten', name: 'Sauerbraten', q: 'sauerbraten', en: 'Beef pot-roast marinated in vinegar.', pt: 'Carne assada marinada em vinagre.' },
    { id: 'de-kuchen', name: 'Kaffee und Kuchen', q: 'konditorei', en: 'Afternoon coffee and cake — Black Forest gateau, cheesecake.', pt: 'Café e bolo à tarde — Floresta Negra, cheesecake.' },
  ] },
  GB: { en: 'United Kingdom', pt: 'Reino Unido', dishes: [
    { id: 'gb-fish', name: 'Fish and chips', q: 'fish and chips', en: 'Battered fish with thick chips — best from a chippy.', pt: 'Peixe panado com batatas grossas — melhor num “chippy”.' },
    { id: 'gb-roast', name: 'Sunday roast', q: 'sunday roast pub', en: 'Roast meat with Yorkshire pudding and gravy, in a pub.', pt: 'Assado de domingo com Yorkshire pudding, num pub.' },
    { id: 'gb-breakfast', name: 'Full English', q: 'full english breakfast', en: 'Eggs, bacon, sausage, beans and toast.', pt: 'Ovos, bacon, salsicha, feijão e torradas.' },
    { id: 'gb-pie', name: 'Pie and mash', q: 'pie and mash', en: 'Meat pie with mashed potato and liquor sauce, East London.', pt: 'Empadão de carne com puré, do leste de Londres.' },
    { id: 'gb-scone', name: 'Cream tea', q: 'cream tea scones', en: 'Scones with clotted cream and jam.', pt: 'Scones com natas espessas e compota.' },
    { id: 'gb-curry', name: 'Curry', q: 'curry house', en: 'British-Indian curry houses are part of local life.', pt: 'As casas de caril anglo-indianas fazem parte da vida local.' },
  ] },
  CH: { en: 'Switzerland', pt: 'Suíça', dishes: [
    { id: 'ch-fondue', name: 'Fondue', q: 'fondue', en: 'Melted cheese with bread to dip — winter, shared.', pt: 'Queijo derretido para molhar pão — no inverno, partilhado.' },
    { id: 'ch-raclette', name: 'Raclette', q: 'raclette', en: 'Melted cheese scraped over potatoes and pickles.', pt: 'Queijo derretido raspado sobre batatas e pickles.' },
    { id: 'ch-roesti', name: 'Rösti', q: 'rösti', en: 'Crisp grated-potato cake.', pt: 'Bolo estaladiço de batata ralada.' },
    { id: 'ch-geschnetzeltes', name: 'Zürcher Geschnetzeltes', q: 'zürcher geschnetzeltes', en: 'Veal strips in cream and mushroom sauce, with rösti.', pt: 'Tiras de vitela em molho de natas e cogumelos, com rösti.' },
    { id: 'ch-magronen', name: 'Älplermagronen', q: 'älplermagronen', en: 'Alpine macaroni with potato, cheese and apple sauce.', pt: 'Massa alpina com batata, queijo e puré de maçã.' },
    { id: 'ch-capuns', name: 'Capuns', q: 'capuns', en: 'Chard leaves wrapped around spätzli dough, from Graubünden.', pt: 'Folhas de acelga com massa de spätzli, dos Grisões.' },
    { id: 'ch-risotto', name: 'Risotto ticinese', q: 'risotto grotto ticino', en: 'In Ticino, eat risotto in a grotto.', pt: 'No Ticino, come-se risoto num “grotto”.' },
  ] },
});

Object.assign(REGIONS, WORLD);

/** Dishes of the region you are in: Portuguese regions in Portugal, the ISO region abroad, else the country. */
export function dishRegionFor(pos, place) {
  if (!place) return null;
  if (place.cc === 'PT') return regionOf(pos);
  return regionByCode(place.iso) ?? (REGIONS[place.cc] ? place.cc : REGIONS[`auto-${place.cc}`] ? `auto-${place.cc}` : null);
}

/** Where to take dishes from: a Portuguese region inside Portugal, otherwise the country code. */
export function dishRegion(pos, cc) {
  if (!cc || cc === 'PT') return regionOf(pos);
  return REGIONS[cc] ? cc : null;
}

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
