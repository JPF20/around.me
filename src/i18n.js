// UI strings, EN first. t() falls back to EN, then to the key itself.
const S = {
  en: {
    'type.building': 'BUILDING', 'type.garden': 'GARDEN', 'type.tree': 'NOTABLE TREE',
    'f.author': 'Architect', 'f.designer': 'Design', 'f.style': 'Style', 'f.status': 'Status',
    'f.area': 'Area', 'f.address': 'Address', 'f.official': 'Official name', 'f.award': 'Award', 'f.recorded': 'Trees', 'f.common': 'Common name', 'f.trunk': 'Trunk', 'f.garden': 'In', 'f.kind': 'Type', 'f.species': 'Species', 'f.crown': 'Crown',
    'source': 'source', 'unverified': 'unverified',
    'nothing': 'Nothing mapped here yet.', 'pilot': 'Pilot area: Estrela · Lapa · Príncipe Real',
    'noLocation': 'Location is off. Tap the map to explore.', 'compass': 'enable compass',
    'around': 'AROUND YOU', 'fig': "fig. 1 — tap the one you're looking at.", 'refresh': 'refresh', 'back': '← back', 'front': 'in front', 'fallback': 'Location is off — showing Estrela. Drag the plan to move.', 'home': '◎ where I am', 'loading': 'Drawing the street…', 'noPlan': 'Street plan unavailable right now; places still listed.', 'tapped': 'Showing the spot you tapped.', 'lookingUp': 'Looking up heritage and gardens nearby…', 'noHeritage': 'Heritage lookup unavailable right now.', 'tab.plan': 'PLAN', 'tab.list': 'LIST', 'group.building': 'BUILDINGS', 'group.garden': 'GARDENS', 'group.tree': 'NOTABLE TREES', 'allNote': 'Everything within 5 km, nearest first.', 'showOnPlan': 'show on plan', 'go': 'take me there →', 'end': '✕ end', 'highlights': 'HIGHLIGHTS', 'arrived': "You've arrived.", 'noRoute': 'No walking route found right now.', 'routing': 'Finding a walking route…', 'in': 'in', 'min': 'MIN', 'orient.off': '↻ rotate', 'orient.on': 'N north up', 'filter.all': 'All', 'filter.building': 'Buildings', 'filter.garden': 'Gardens', 'filter.tree': 'Trees',
  },
  pt: {
    'type.building': 'EDIFÍCIO', 'type.garden': 'JARDIM', 'type.tree': 'ÁRVORE NOTÁVEL',
    'f.author': 'Arquiteto', 'f.designer': 'Projeto', 'f.style': 'Estilo', 'f.status': 'Classificação',
    'f.area': 'Área', 'f.address': 'Morada', 'f.official': 'Nome oficial', 'f.award': 'Prémio', 'f.recorded': 'Árvores', 'f.common': 'Nome comum', 'f.trunk': 'Tronco', 'f.garden': 'Em', 'f.kind': 'Tipo', 'f.species': 'Espécie', 'f.crown': 'Copa',
    'source': 'fonte', 'unverified': 'por verificar',
    'nothing': 'Ainda nada mapeado aqui.', 'pilot': 'Zona piloto: Estrela · Lapa · Príncipe Real',
    'noLocation': 'Localização desligada. Toca no mapa para explorar.', 'compass': 'ativar bússola',
    'around': 'À TUA VOLTA', 'fig': 'fig. 1 — toca no que estás a ver.', 'refresh': 'atualizar', 'back': '← voltar', 'front': 'à frente', 'fallback': 'Localização desligada — a mostrar a Estrela. Arrasta a planta para mudar.', 'home': '◎ onde estou', 'loading': 'A desenhar a rua…', 'noPlan': 'Planta da rua indisponível de momento; os lugares continuam listados.', 'tapped': 'A mostrar o ponto onde tocaste.', 'lookingUp': 'À procura de património e jardins por perto…', 'noHeritage': 'Pesquisa de património indisponível de momento.', 'tab.plan': 'PLANTA', 'tab.list': 'LISTA', 'group.building': 'EDIFÍCIOS', 'group.garden': 'JARDINS', 'group.tree': 'ÁRVORES NOTÁVEIS', 'allNote': 'Tudo num raio de 5 km, do mais perto para o mais longe.', 'showOnPlan': 'ver na planta', 'go': 'levar-me lá →', 'end': '✕ terminar', 'highlights': 'DESTAQUES', 'arrived': 'Chegaste.', 'noRoute': 'Não encontrei um percurso a pé de momento.', 'routing': 'A procurar um percurso a pé…', 'in': 'daqui a', 'min': 'MIN', 'orient.off': '↻ rodar', 'orient.on': 'N norte fixo', 'filter.all': 'Tudo', 'filter.building': 'Edifícios', 'filter.garden': 'Jardins', 'filter.tree': 'Árvores',
  },
};
export const t = (key, lang = 'en') => S[lang]?.[key] ?? S.en[key] ?? key;
