// Local picks: places recommended by food writers, guides and local press,
// each with its sources. Researched 19-12-2026. Notes are short summaries in our own words.
const CITIES = { beja: { lat: 38.0151, lon: -7.8632, km: 6 }, lisboa: { lat: 38.7223, lon: -9.1393, km: 12 } };

export const PICKS = [
  // ---- Beja
  { id: 'adega-25-abril', city: 'beja', name: 'Adega Típica 25 de Abril', match: ['25 de abril'], address: 'Rua da Moeda 23, Beja', dishes: ['porco-preto', 'migas'],
    note: { en: 'Rustic adega with Alentejo cooking; known for grilled black pork and good value. Closed Mondays, no dinner on Sundays.', pt: 'Adega rústica de cozinha alentejana; conhecida pelo porco preto grelhado e pelo bom preço. Fecha à segunda e não serve jantar ao domingo.' },
    sources: [{ label: "Fodor's", url: 'https://fodors.fodors.com/world/europe/portugal/evora-and-the-alentejo/restaurants/reviews/adega-tipica-25-abril-595796' }] },
  { id: 'luiz-da-rocha', city: 'beja', name: 'Luiz da Rocha', match: ['luiz da rocha', 'luis da rocha'], address: 'Rua Capitão João Francisco de Sousa 63, Beja', dishes: ['sericaia'],
    note: { en: 'Historic pastry shop, open since 1893, for convent sweets and coffee; Alentejo dishes in the dining room upstairs.', pt: 'Pastelaria histórica, aberta desde 1893, de doces conventuais e café; pratos alentejanos na sala do primeiro andar.' },
    sources: [{ label: "Fodor's", url: 'https://fodors.fodors.com/world/europe/portugal/evora-and-the-alentejo/restaurants/brunch' }, { label: 'Lifecooler', url: 'https://lifecooler.com/artigo/atividades/caf-restaurante-luiz-da-rocha/415871' }] },
  { id: 'maria-papoila', city: 'beja', name: 'Maria Papoila', match: ['maria papoila'], address: 'Rua Sousa Porto 43, Beja', dishes: ['migas', 'acorda'],
    note: { en: 'Traditional Alentejo food that locals like; good for a quick lunch between sights.', pt: 'Comida alentejana tradicional de que os locais gostam; boa para um almoço rápido entre visitas.' },
    sources: [{ label: "Fodor's", url: 'https://fodors.fodors.com/world/europe/portugal/evora-and-the-alentejo/restaurants/reviews/maria-papoila-595401' }] },
  { id: 'o-arbitro', city: 'beja', name: 'O Árbitro', match: ['o arbitro', 'arbitro'], address: 'Rua Conselheiro Meneses 4, Beja', dishes: ['porco-alentejana'],
    note: { en: 'Small, simple local restaurant with traditional food at modest prices.', pt: 'Restaurante pequeno e simples, de gente da terra, com comida tradicional a preços modestos.' },
    sources: [{ label: 'Wanderlog', url: 'https://wanderlog.com/list/geoCategory/312459' }] },
  { id: 'taberna-a-pipa', city: 'beja', name: 'Taberna A Pipa', match: ['a pipa', 'taberna a pipa'], address: 'Rua da Moeda 8, Beja', dishes: ['porco-preto'],
    note: { en: 'Typical adega: nothing fancy, everyday Alentejo food.', pt: 'Adega típica: nada de requintes, comida alentejana do dia a dia.' },
    sources: [{ label: 'Petit Futé', url: 'https://petitfute.com/v45417-beja/c1165-restaurants/c1031-cuisines-du-monde/c1036-cuisine-mediterraneenne/c83-restaurant-portugais' }] },
  { id: 'menau', city: 'beja', name: 'Menau – À da Patrícia', match: ['menau', 'a da patricia'], address: 'Rua Dr. Teófilo Braga 10A, Beja', dishes: [],
    note: { en: 'Fresh fish and seafood on the grill, popular with residents; lunch only.', pt: 'Peixe fresco e marisco grelhado, procurado pelos residentes; só ao almoço.' },
    sources: [{ label: 'Bella Ciao', url: 'https://bellaciao.pt/restaurante/menau-a-da-patricia/' }] },
  // ---- Lisboa
  { id: 'ze-da-mouraria', city: 'lisboa', name: 'Zé da Mouraria', match: ['ze da mouraria'], address: 'Rua João do Outeiro 24, Lisboa', dishes: ['bras'],
    note: { en: 'Loud lunch room famous for huge portions of salt cod, where Lisbon chefs go on their day off.', pt: 'Sala barulhenta de almoço, famosa pelas doses enormes de bacalhau, onde os chefs de Lisboa vão no dia de folga.' },
    sources: [{ label: 'Mes Prestiges', url: 'https://mesprestiges.com/en/lisboa/stories/where-lisbon-actually-eats-tasca-petisco-revival' }, { label: 'Olá Daniela', url: 'https://oladaniela.com/?p=12952' }] },
  { id: 'casa-do-alentejo', city: 'lisboa', name: 'Casa do Alentejo', match: ['casa do alentejo'], address: 'Rua das Portas de Santo Antão 58, Lisboa', dishes: ['migas', 'acorda'],
    note: { en: 'Alentejo dishes such as migas in Lisbon, in a palace with a Moorish courtyard.', pt: 'Pratos alentejanos como as migas, em Lisboa, num palácio com pátio mourisco.' },
    sources: [{ label: 'Olá Daniela', url: 'https://oladaniela.com/tascas-lisbon/' }] },
  { id: 'ze-dos-cornos', city: 'lisboa', name: 'Tasca Zé dos Cornos', match: ['ze dos cornos'], address: 'Beco dos Surradores 5, Lisboa', dishes: ['bras'],
    note: { en: 'A classic, unpretentious tasca often named for its authenticity.', pt: 'Tasca clássica e sem pretensões, muitas vezes apontada pela autenticidade.' },
    sources: [{ label: 'Dica de Portugal', url: 'https://dicadeportugal.com/?p=19808' }] },
  { id: 'merendinha-do-arco', city: 'lisboa', name: 'A Merendinha do Arco', match: ['merendinha do arco'], address: 'Rua dos Sapateiros 230, Lisboa', dishes: [],
    note: { en: 'Daily dish of the day in the Baixa, at an honest price.', pt: 'Prato do dia na Baixa, a preço honesto.' },
    sources: [{ label: 'Dica de Portugal', url: 'https://dicadeportugal.com/?p=19808' }] },
  { id: 'cantina-das-freiras', city: 'lisboa', name: 'Cantina das Freiras', match: ['cantina das freiras', 'refeitorio'], address: 'Travessa do Ferragial 1, Lisboa', dishes: [],
    note: { en: 'Cafeteria run by nuns, very cheap, with one of the best views over the river.', pt: 'Cantina gerida por freiras, muito barata, com uma das melhores vistas sobre o rio.' },
    sources: [{ label: 'Mes Prestiges', url: 'https://mesprestiges.com/en/lisboa/where-locals-eat-lisboa' }, { label: 'Dica de Portugal', url: 'https://dicadeportugal.com/?p=19808' }] },
  { id: 'o-trevo', city: 'lisboa', name: 'O Trevo', match: ['o trevo'], address: 'Praça Luís de Camões 48, Lisboa', dishes: ['bifana'],
    note: { en: 'Quick bifana at the counter.', pt: 'Bifana rápida ao balcão.' },
    sources: [{ label: 'Dica de Portugal', url: 'https://dicadeportugal.com/?p=19808' }] },
  { id: 'carvoaria-jacto', city: 'lisboa', name: 'Carvoaria Jacto', match: ['carvoaria jacto', 'jacto'], address: 'Lisboa', dishes: [],
    note: { en: 'Charcoal-grilled meats and generous portions, popular with locals.', pt: 'Carnes na brasa e doses generosas, popular entre os locais.' },
    sources: [{ label: 'Lisbon Lisboa Portugal', url: 'https://lisbonlisboaportugal.com/Lisbon-information/lisbon-restaurants-where-to-eat.html' }, { label: 'Authentic Food Quest', url: 'https://authenticfoodquest.com/lisbon-restaurants-local-food/' }] },
  { id: 'maca-verde', city: 'lisboa', name: 'Maçã Verde', match: ['maca verde'], address: 'Alfama, Lisboa', dishes: [],
    note: { en: 'Inexpensive tasca with authentic Portuguese food.', pt: 'Tasca barata de comida portuguesa autêntica.' },
    sources: [{ label: 'Lisbon Lisboa Portugal', url: 'https://lisbonlisboaportugal.com/Lisbon-information/lisbon-restaurants-where-to-eat.html' }] },
  { id: 'cafe-sao-bento', city: 'lisboa', name: 'Café de São Bento', match: ['cafe de sao bento', 'cafe sao bento'], address: 'Rua de São Bento 212, Lisboa', dishes: ['prego'],
    note: { en: 'Old-fashioned steakhouse, loved by locals for more than 35 years.', pt: 'Casa de bifes à antiga, querida pelos locais há mais de 35 anos.' },
    sources: [{ label: 'Hotels.com', url: 'https://uk.hotels.com/go/portugal/places-locals-love-to-eat-lisbon' }] },
  { id: 'tasca-da-esquina', city: 'lisboa', name: 'Tasca da Esquina', match: ['tasca da esquina'], address: 'Rua Domingos Sequeira 41, Lisboa', dishes: [],
    note: { en: 'A chef’s take on the tasca in Campo de Ourique — modern, but rooted in tradition.', pt: 'A tasca vista por um chef, em Campo de Ourique — moderna, mas com raiz tradicional.' },
    sources: [{ label: 'Spotted by Locals', url: 'https://spottedbylocals.com/lisbon/tasca-da-esquina' }] },
  { id: 'velho-eurico', city: 'lisboa', name: 'O Velho Eurico', match: ['velho eurico'], address: 'Largo de São Cristóvão 3, Lisboa', dishes: [],
    note: { en: 'A reinvented old tasca in Mouraria, lively and busy.', pt: 'Tasca antiga reinventada na Mouraria, animada e sempre cheia.' },
    sources: [{ label: 'Travel + Leisure', url: 'https://sg.style.yahoo.com/found-best-places-eat-lisbon-131300139.html' }] },
];

const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const km = (a, b) => Math.hypot((a.lat - b.lat) * 111.32, (a.lon - b.lon) * 111.32 * Math.cos((a.lat * Math.PI) / 180));

/** 'beja' | 'lisboa' | null */
export function cityOf(p) {
  for (const [id, c] of Object.entries(CITIES)) if (km(p, c) <= c.km) return id;
  return null;
}

/** Mark food places that match a pick; return the picks not found on the map, as unplaced places. */
export function applyPicks(food, at) {
  const city = cityOf(at);
  const mine = PICKS.filter((p) => p.city === city);
  const found = new Set();
  const places = food.map((f) => {
    const n = ` ${norm(f.name?.pt ?? '')} `;
    const pick = mine.find((p) => p.match.some((m) => n.includes(` ${norm(m)} `)));
    if (!pick) return f;
    found.add(pick.id);
    return { ...f, pick, local: true };
  });
  const unplaced = mine.filter((p) => !found.has(p.id)).map((pick) => ({
    id: `pick-${pick.id}`, type: 'food', kind: 'restaurant', local: true, pick, name: { pt: pick.name },
    fields: {}, links: [{ label: 'Google Maps', url: `https://www.google.com/maps/search/${encodeURIComponent(`${pick.name} ${pick.address}`).replace(/%20/g, '+')}` }],
  }));
  return { places, unplaced };
}

/** A filled-in request for gems in a city nobody has researched yet (a GitHub issue on the app's repo). */
export function askGemsUrl(place, at) {
  const ll = `${at.lat.toFixed(4)}, ${at.lon.toFixed(4)}`;
  const q = new URLSearchParams({
    title: `Gemas: ${place.city} (${place.cc})`,
    labels: 'gemas',
    body: `Pedido da app Around me.\n\nCidade: ${place.city}\nPaís: ${place.cc}\nLocal: ${ll}\nhttps://jpf20.github.io/around.me/?at=${ll.replace(' ', '')}`,
  });
  return `https://github.com/JPF20/around.me/issues/new?${q}`;
}
