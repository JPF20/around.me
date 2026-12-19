import { t } from './i18n.js';

const pick = (obj, lang) => (obj == null ? '' : typeof obj === 'string' ? obj : obj[lang] ?? obj.en ?? '');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Plain data for one card in one language. */
export function cardModel(place, lang = 'en') {
  const lines = [], unverified = [], sources = [];
  for (const [key, f] of Object.entries(place.fields ?? {})) {
    const value = pick(f.value, lang);
    if (!value) continue;
    lines.push(`${t('f.' + key, lang)}: ${value}`);
    if (!f.source) unverified.push(key);
    else if (!sources.some((s) => s.url === f.source.url)) sources.push(f.source);
  }
  return {
    type: place.type,
    tag: [t('type.' + place.type, lang), place.year].filter(Boolean).join(' · '),
    title: pick(place.name, lang),
    lines, unverified, sources,
    species: place.species,
    blurb: pick(place.blurb, lang) || undefined,
  };
}

/** HTML for the card sheet. All text is escaped. */
export function renderCard(m, lang = 'en') {
  const [type, year = ''] = m.tag.split(' · ');
  const rows = m.lines.map((l) => {
    const i = l.indexOf(': ');
    return `<div><span>${esc(l.slice(0, i))}</span><span>${esc(l.slice(i + 2))}</span></div>`;
  }).join('');
  return `<article class="card ${esc(m.type)}">
<div class="tag"><span class="t">${esc(type)}</span><span>${esc(year)}</span></div>
<h2>${esc(m.title)}</h2>
<div class="meta">${rows}</div>
${m.blurb ? `<p class="blurb">${esc(m.blurb)}</p>` : ''}
${m.species?.length ? `<div class="sp">${m.species.map((s) => `<i>${esc(s)}</i>`).join('')}</div>` : ''}
${m.unverified.length ? `<p class="unv">${esc(t('unverified', lang))}: ${m.unverified.map((k) => esc(t('f.' + k, lang))).join(', ')}</p>` : ''}
<div class="foot">${m.sources.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)} ↗</a>`).join(' · ')}</div>
</article>`;
}
