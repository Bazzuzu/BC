// Options page, variant 2 — an experiment outside the design system (see options-2.html). The request, the options and
// the tags are variant 1's (options-data.js); here — the filters and variant 2's card.
// Filters (options-logic.md, «Вариант 2»): Recommended — the expert's first picks; Cheapest — the cheapest; Fastest —
// the fastest (the time of both flights); All — every option, the expert's pick first, then by price.
// tabs.js sends tabs-change; menu.js runs the site menu.
import { AIRLINE, CABIN, OPTIONS, PLACE, PRECLEARANCE, REQUEST, VARIANTS, badgesOf, classify, day, esc, fmt, tripTime } from './options-data.js';

// [Открыто] How many options a filter shows: «one or two» — two, fewer if the page has fewer.
const FILTER_SIZE = 2;

// Amenities (Figma: Amenities, node 121:25511): the name and the icon (images/amenity-*.svg).
const AMENITY = {
  'lie-flat': 'Lie-flat seat', suite: 'Suite with door', wifi: 'Wi-Fi', aisle: 'Direct aisle access',
  bar: 'Bar on board', lounge: 'Lounge access', 'standard-seat': 'Standard seat', 'middle-free': 'Middle seat kept free',
  snack: 'Snack and drink',
};

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const hours = (min) => `${Math.floor(min / 60)}h ${String(min % 60).padStart(2, '0')}m`;
const byPrice = (a, b) => a.price - b.price || a.rank - b.rank;

const params = new URLSearchParams(location.search);
const variant = VARIANTS[params.get('variant')] ? params.get('variant') : 'mid';
const options = OPTIONS.filter((o) => VARIANTS[variant].includes(o.id)).map((o) => ({ ...o, ...classify(o) }));
const badges = badgesOf(options);
const pick = [...options].sort((a, b) => a.rank - b.rank)[0];

// The filters: the options and, under the name, what the filter stands for (Figma: «Advisor’s pick $3,125»,
// «$3,000», «$3,200 · 14h 40m», «6 options») — worked out from the options, not written by hand.
const recommended = [...options].sort((a, b) => a.rank - b.rank).slice(0, FILTER_SIZE);
const cheapest = [...options].sort(byPrice).slice(0, FILTER_SIZE);
const fastest = [...options].sort((a, b) => tripTime(a) - tripTime(b) || byPrice(a, b)).slice(0, FILTER_SIZE);
const all = [...options].sort((a, b) => (b === pick) - (a === pick) || byPrice(a, b));
const FILTERS = [
  { id: 'recommended', name: 'Recommended', note: `Advisor’s pick ${fmt(pick.price)}`, rows: recommended },
  { id: 'cheapest', name: 'Cheapest', note: fmt(cheapest[0].price), rows: cheapest },
  { id: 'fastest', name: 'Fastest', note: `${fmt(fastest[0].price)} · ${hours(tripTime(fastest[0]))}`, rows: fastest },
  { id: 'all', name: 'All', note: plural(options.length, 'option'), rows: all },
];

// ---------- The card ----------

function logoHtml(code) {
  const [name, src] = AIRLINE[code];
  return `<span class="offer__logo"><img src="${src}" alt="${esc(name)}"></span>`;
}

// The stops line: «1 stop · 2h 20m in DUB» when the layover time is known, else «1 stop · DUB».
const stopsText = (l) => (l.layover ? l.stops.replace(/·\s*(\w+)$/, `· ${l.layover} in $1`) : l.stops);

// A flight. An airport other than the requested one and a date other than the requested one are named under the
// time in the brand color (Figma: «EWR • Wed, Jan 13»), so a change is seen in the flight itself, not only in a tag.
function legHtml(label, l, requested, date) {
  const changed = !requested.from.includes(l.from) || Boolean(l.shift);
  const from = l.shift ? `${esc(l.from)} • ${day(date, l.shift)}` : esc(l.from);
  const toChanged = !requested.to.includes(l.to);
  return `<div class="offer__leg" role="group" aria-label="${label}">
    ${logoHtml(l.code)}
    <p class="offer__point"><span class="offer__time">${esc(l.dep)}</span><span class="offer__airport${changed ? ' pq2-changed' : ''}">${from}</span></p>
    <p class="offer__path${l.stop ? ' offer__path--stop' : ''}"><span>${esc(l.dur)}</span><span class="offer__line" aria-hidden="true"></span><span>${esc(stopsText(l))}</span></p>
    <p class="offer__point offer__point--end"><span class="offer__time">${esc(l.arr)}${l.plus ? `<span class="offer__plus" aria-label=", next day">+${l.plus}</span>` : ''}</span><span class="offer__airport${toChanged ? ' pq2-changed' : ''}">${esc(l.to)}</span></p>
  </div>`;
}

// ---------- The open card: the flights of the trip (Figma: node 116:13245) ----------

const amenitiesHtml = (list = []) => (list.length ? `<ul class="pq2-offer__amenities" aria-label="On board">${list.map((a) => `<li><span class="icon pq2-icon--${a}" aria-hidden="true"></span>${AMENITY[a]}</li>`).join('')}</ul>` : '');
const clock = (t) => { const [, h, m, pm] = t.match(/(\d+):(\d+) (AM|PM)/); return (Number(h) % 12 + (pm === 'PM' ? 12 : 0)) * 60 + Number(m); };
const place = (code) => `<b>${esc(PLACE[code][0])}</b> ${esc(PLACE[code][1])} (${code})`;
// The flights of a leg: its segments, or the leg itself for a nonstop.
const segmentsOf = (l) => (l.segments || [{ ...l, arrDay: l.plus || 0 }]).map((g) => ({ code: l.code, day: 0, arrDay: 0, ...g }));
const marker = (icon) => `<span class="pq2-step__marker" aria-hidden="true"><span class="pq2-step__icon"><span class="icon ${icon}"></span></span></span>`;

// A leg of the trip: the heading («New York to London», «1 stop • 10h 05m») and a timeline — each flight's takeoff
// (time, date, airport, terminal, duration; the airline, flight, plane and cabin on the right), its landing with what is
// on board, and the layover between flights. Solid line — in the air, dashed — on the ground.
function tripHtml(o, which, date) {
  const l = o[which], segs = segmentsOf(l), shift = l.shift || 0, stops = segs.length - 1;
  const id = `offer-${o.id}-${which}`;
  const steps = segs.flatMap((g, i) => {
    const last = i === stops, next = segs[i + 1];
    const items = [`<li class="pq2-step pq2-step--takeoff">${marker('icon--flight-takeoff')}
      <div class="pq2-step__body"><p><b>${esc(g.dep)}</b> ${day(date, shift + g.day)}<br>${place(g.from)}<br>Terminal: ${esc(g.term)}</p><p>Flight duration: <b>${esc(g.dur)}</b></p></div>
      <div class="pq2-step__airline"><span class="pq2-step__logo"><img src="${AIRLINE[g.code][1]}" alt=""></span><p>${esc(AIRLINE[g.code][0])} • ${esc(g.no)}<br>${esc(g.plane)}<br>${esc(g.cabin)}${g.op ? `<br>Operated by ${esc(g.op)}` : ''}</p></div>
    </li>`, `<li class="pq2-step pq2-step--land${last ? ' pq2-step--end' : ''}">${marker('icon--flight-land')}
      <div class="pq2-step__body"><p><b>${esc(g.arr)}</b> ${day(date, shift + g.arrDay)}<br>${place(g.to)}</p>${amenitiesHtml(CABIN[g.cabin])}</div>
    </li>`];
    if (!last) {
      const wait = clock(next.dep) + next.day * 1440 - clock(g.arr) - g.arrDay * 1440;
      const clearance = which === 'back' && PRECLEARANCE.includes(g.to) ? ' · US preclearance' : '';
      items.push(`<li class="pq2-step pq2-step--layover">${marker('pq2-icon--layover')}
        <div class="pq2-step__body"><p>Layover: <b>${hours(wait)} in ${esc(PLACE[g.to][0])}${clearance}</b></p></div>
      </li>`);
    }
    return items;
  });
  return `<section class="pq2-trip" aria-labelledby="${id}">
    <div class="pq2-trip__head"><h3 class="pq2-trip__title" id="${id}">${esc(PLACE[l.from][0])} to ${esc(PLACE[l.to][0])}</h3><p>${stops ? plural(stops, 'stop') : 'Nonstop'} • ${esc(l.dur)}</p></div>
    <ol class="pq2-trip__steps">${steps.join('')}</ol>
  </section>`;
}

const airlinesOf = (o) => [...new Set([o.out.code, o.back.code])].map((c) => AIRLINE[c][0]).join(' and ');

function cardHtml(o) {
  const tags = [
    ...badges(o).map(([type, label]) => `<li class="tag tag--sm ${type}">${esc(label)}</li>`),
    // TODO: as in variant 1 — the information tags are tag--subtle and the warnings tag--critical until the owner
    // decides (Figma shows the changes on a light brand surface: no such tag in the collection).
    ...o.changes.map((c) => `<li class="tag tag--sm tag--subtle">${esc(c)}</li>`),
    ...o.warnings.map((w) => `<li class="tag tag--sm tag--critical">${esc(w)}</li>`),
  ];
  const outward = { from: REQUEST.from, to: REQUEST.to }, home = { from: REQUEST.to, to: REQUEST.from };
  const name = `${airlinesOf(o)}, ${fmt(o.price)} per traveler`;
  const amenities = (o.amenities || []).map((a) => `<li><span class="icon pq2-icon--${a}" aria-hidden="true"></span>${AMENITY[a]}</li>`).join('');
  const save = o.airlinePrice ? o.airlinePrice - o.price : 0;
  return `<li><article class="offer pq2-offer" aria-label="${esc(name)}">
    <div class="offer__main">
      ${tags.length ? `<ul class="offer__tags" aria-label="About this option">${tags.join('')}</ul>` : ''}
      ${legHtml('Out', o.out, outward, REQUEST.out)}
      ${legHtml('Back', o.back, home, REQUEST.back)}
      <p class="pq2-offer__airlines"><span>${esc(airlinesOf(o))}</span>${o.facts ? `<span class="pq2-offer__dot" aria-hidden="true">·</span><span class="pq2-offer__facts">${esc(o.facts)}</span>` : ''}</p>
      ${amenities ? `<ul class="pq2-offer__amenities" aria-label="On board">${amenities}</ul>` : ''}
      <div class="offer__why">
        <button class="button button--text-brand" type="button" aria-expanded="false" aria-controls="offer-${o.id}-details"><span class="button__label">See full details</span><span class="button__icon icon icon--expand-more" aria-hidden="true"></span></button>
      </div>
    </div>
    <div class="offer__aside"><div class="pq2-offer__deal">
      <div class="offer__price">
        ${save > 0 ? `<p class="pq2-offer__airline-price">Airline price ${fmt(o.airlinePrice)}<br><b>Save ${fmt(save)} per traveler</b></p>` : ''}
        <p class="pq2-offer__amount">${fmt(o.price)}</p>
        <p class="pq2-offer__per">per traveler<br>${fmt(o.price * REQUEST.pax)} total for ${REQUEST.pax} adults<br>taxes &amp; fees included</p>
      </div>
      <a class="button button--sm offer__book" href="#" aria-label="Review & Book: ${esc(name)}"><span class="button__label">Review &amp; Book</span><span class="button__icon icon icon--chevron-right" aria-hidden="true"></span></a>
    </div></div>
    <div class="pq2-offer__details" id="offer-${o.id}-details" hidden>
      <p class="pq2-offer__note">${esc(o.note)}</p>
      ${tripHtml(o, 'out', REQUEST.out)}
      ${tripHtml(o, 'back', REQUEST.back)}
    </div>
  </article></li>`;
}

// ---------- The page ----------

document.getElementById('options-title').textContent = `${plural(options.length, 'flight option')} for your trip`;

const list = document.getElementById('options-list');
const panel = document.getElementById('options-panel');
const render = (id) => { list.innerHTML = FILTERS.find((f) => f.id === id).rows.map(cardHtml).join(''); };

document.querySelector('.pq2-tabs').innerHTML = FILTERS.map(({ id, name, note }, i) => `<button class="pq2-tabs__tab" type="button" role="tab" id="filter-${id}" aria-selected="${i === 0}" aria-controls="options-panel"${i ? ' tabindex="-1"' : ''} data-filter="${id}"><span class="pq2-tabs__name">${name}<span class="icon icon--check" aria-hidden="true"></span></span><span class="pq2-tabs__note">${note}</span></button>`).join('');
panel.setAttribute('aria-labelledby', `filter-${FILTERS[0].id}`);
render(FILTERS[0].id);

// All the filters control one panel: tabs.js hides the panels of the tabs not chosen, so the panel is shown again here.
document.addEventListener('tabs-change', (event) => {
  const { tab } = event.detail;
  if (!tab.closest('.pq2-tabs')) return;
  panel.hidden = false;
  panel.setAttribute('aria-labelledby', tab.id);
  render(tab.dataset.filter);
});

// The site menu links to the variants of the page; the current one is marked.
for (const link of document.querySelectorAll('#site-nav [data-variant]')) {
  if (link.dataset.variant === variant) link.setAttribute('aria-current', 'page');
}

// «See full details» — a disclosure: the expert's note and the flights of the trip open under the button, inside the card;
// the button becomes «Hide details».
document.addEventListener('click', (event) => {
  const button = event.target.closest('.offer__why > .button');
  if (!button) return;
  const open = button.getAttribute('aria-expanded') !== 'true';
  button.setAttribute('aria-expanded', open);
  document.getElementById(button.getAttribute('aria-controls')).hidden = !open;
  button.querySelector('.button__label').textContent = open ? 'Hide details' : 'See full details';
  const icon = button.querySelector('.icon');
  icon.classList.toggle('icon--expand-less', open);
  icon.classList.toggle('icon--expand-more', !open);
});
