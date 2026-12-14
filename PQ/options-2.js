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

// The line between the times (Figma: Stops & duration, node 65:9139; two stops — node 173:4044): the time in the air
// above, a thin line cut by a short dark mark at each stop, and under it the stops — «Nonstop», «1 stop · 2h 20m in
// DUB», «2 stops · 13h 05m total». Stops — from the flights of the leg (segments), else from «1 stop · DUB».
const stopCount = (l) => (l.segments ? l.segments.length - 1 : Number((l.stops.match(/^(\d+) stop/) || [0, 0])[1]));
function pathHtml(l) {
  const n = stopCount(l);
  let text = stopsText(l);
  if (n > 1 && l.segments) {
    const segs = segmentsOf(l);
    const wait = segs.slice(0, -1).reduce((sum, g, i) => sum + clock(segs[i + 1].dep) + segs[i + 1].day * 1440 - clock(g.arr) - g.arrDay * 1440, 0);
    text = `${n} stops · ${hours(wait)} total`;
  }
  const line = Array.from({ length: n + 1 }, () => '<span class="pq2-route__part"></span>').join('<span class="pq2-route__stop"></span>');
  return `<p class="offer__path"><span>${esc(l.dur)}</span><span class="pq2-route" aria-hidden="true">${line}</span><span>${esc(text)}</span></p>`;
}

// A flight. An airport other than the requested one and a date other than the requested one are named under the
// time in the brand color (Figma: «EWR • Wed, Jan 13»), so a change is seen in the flight itself, not only in a tag.
function legHtml(label, l, requested, date) {
  const changed = !requested.from.includes(l.from) || Boolean(l.shift);
  const from = l.shift ? `${esc(l.from)} • ${day(date, l.shift)}` : esc(l.from);
  const toChanged = !requested.to.includes(l.to);
  return `<div class="offer__leg" role="group" aria-label="${label}">
    ${logoHtml(l.code)}
    <p class="offer__point"><span class="offer__time">${esc(l.dep)}</span><span class="offer__airport${changed ? ' pq2-changed' : ''}">${from}</span></p>
    ${pathHtml(l)}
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

const airlinesOf = (o) => [...new Set([o.out, o.back].filter(Boolean).map((l) => l.code))].map((c) => AIRLINE[c][0]).join(' and ');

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

// ---------- Compare (on All): the options side by side, in a dialog ----------
// Columns: at first the first option of Recommended, Cheapest and Fastest; one option that is best in two ways is one
// column with both labels, and the next of the expert's picks fills the place — up to three columns. Each column head
// has a list to put another option in its place (one already in another column swaps places with it).
// Rows: each flight (date, times, duration, route, stops, flights, planes, cabins), what is on board, the price.
// «Show only differences» (on at first) hides the rows that are the same in every column; a group with nothing
// different says so. The best value of a row is named in words («Shortest», «Lowest price»), not only by color.

let columns = (() => {
  const cols = [];
  for (const o of [recommended[0], cheapest[0], fastest[0]]) if (!cols.includes(o)) cols.push(o);
  for (const o of [...options].sort((a, b) => a.rank - b.rank)) {
    if (cols.length >= 3) break;
    if (!cols.includes(o)) cols.push(o);
  }
  return cols;
})();
let diffOnly = true;

// The flights of the trip, in order: one way — one, round trip — two, multi-city — as many as in the request
// (REQUEST.flights: [{ key, from, to, date }], each option then carries a leg under each key). More than one — tabs
// over the table, one flight at a time; one — no tabs.
const FLIGHTS = REQUEST.flights || [
  { key: 'out', from: REQUEST.from, to: REQUEST.to, date: REQUEST.out },
  ...(REQUEST.back ? [{ key: 'back', from: REQUEST.to, to: REQUEST.from, date: REQUEST.back }] : []),
];
const TRIP = FLIGHTS.length === 1 ? 'one way' : REQUEST.flights ? 'multi-city' : 'round trip';
let flight = 0;
const cityOf = (codes) => esc(PLACE[codes[0]][0]);

// Why an option is worth comparing: the filters it is best in; otherwise its first tag on the card.
const labelsOf = (o) => {
  const won = [[recommended[0], 'Recommended'], [cheapest[0], 'Cheapest'], [fastest[0], 'Fastest']].filter(([w]) => w === o).map(([, l]) => [l, 'tag--positive']);
  if (won.length) return won;
  const [first] = badges(o);
  return [[first ? first[1] : 'Also recommended', 'tag--subtle']];
};

const sr = (text) => `<span class="pq2-sr">${text}</span>`;
const arrow = `<span aria-hidden="true">→</span>${sr('to')}`;
const minutesOf = (dur) => dur.match(/(\d+)h (\d+)m/).slice(1).reduce((h, m) => h * 60 + Number(m));
// The best value of a row (the lowest, or the highest with most): only when the values differ.
const bestOf = (values, word, most = false) => {
  const top = most ? Math.max(...values) : Math.min(...values);
  return values.map((v) => (values.some((x) => x !== top) && v === top ? ` <span class="pq2-best"><span class="icon icon--check" aria-hidden="true"></span>${word}</span>` : ''));
};
// A row: the cells, then the best marks. The same in every column (marks aside) — left out in «only differences».
const row = (label, cells, marks = []) => {
  if (diffOnly && cells.every((c) => c === cells[0])) return '';
  return `<tr><th scope="row">${label}</th>${cells.map((c, i) => `<td>${c}${marks[i] || ''}</td>`).join('')}</tr>`;
};
const group = (title, rows) => `<tbody><tr class="pq2-compare__group"><th scope="rowgroup" colspan="${columns.length + 1}">${title}</th></tr>${rows.join('')
  || `<tr class="pq2-compare__same"><td colspan="${columns.length + 1}">Same for all options</td></tr>`}</tbody>`;
const shiftWords = (s) => `${plural(Math.abs(s), 'day')} ${s > 0 ? 'later' : 'earlier'}`;
const layovers = (segs) => segs.slice(0, -1).map((g, i) => ({ at: g.to,
  wait: clock(segs[i + 1].dep) + segs[i + 1].day * 1440 - clock(g.arr) - g.arrDay * 1440 }));

// The rows of one flight of the trip.
function legRows(f) {
  const legs = columns.map((o) => o[f.key]);
  const requested = f.from, requestedTo = f.to;
  const segs = legs.map(segmentsOf);
  return group(`${cityOf(f.from)} to ${cityOf(f.to)}`, [
    row('Date', legs.map((l) => (l.shift ? `<span class="pq2-changed">${day(f.date, l.shift)}</span><br><span class="pq2-compare__note">${shiftWords(l.shift)}</span>` : day(f.date, 0)))),
    row('Time', legs.map((l) => `${esc(l.dep)} ${arrow} ${esc(l.arr)}${l.plus ? ` <span class="pq2-compare__plus">+${l.plus}</span>${sr('next day')}` : ''}`)),
    row('Duration', legs.map((l) => esc(l.dur)), bestOf(legs.map((l) => minutesOf(l.dur)), 'Shortest')),
    row('Route', segs.map((ss) => [ss[0].from, ...ss.map((g) => g.to)].map((c, i, all) => {
      const changed = (i === 0 && !requested.includes(c)) || (i === all.length - 1 && !requestedTo.includes(c));
      return changed ? `<span class="pq2-changed">${c}</span>` : c;
    }).join(` ${arrow} `))),
    row('Stops', segs.map((ss) => (ss.length === 1 ? 'Nonstop' : `${plural(ss.length - 1, 'stop')}<br>${layovers(ss).map((w) => `${hours(w.wait)} in ${esc(PLACE[w.at][0])}${f.key === 'back' && PRECLEARANCE.includes(w.at) ? ' · US preclearance' : ''}`).join('<br>')}`)),
      bestOf(segs.map((ss) => ss.length), 'Fewest stops')),
    row('Flights', segs.map((ss) => ss.map((g) => esc(g.no)).join(', '))),
    row('Aircraft', segs.map((ss) => ss.map((g) => esc(g.plane)).join('<br>'))),
    row('Cabin', segs.map((ss) => [...new Set(ss.map((g) => g.cabin))].map(esc).join('<br>'))),
  ]);
}

// On board: what the cabin of the long flight of this flight of the trip has.
function boardRows(f) {
  const main = (l) => segmentsOf(l).reduce((a, b) => (minutesOf(b.dur) > minutesOf(a.dur) ? b : a));
  const has = columns.map((o) => CABIN[main(o[f.key]).cabin] || []);
  return group('On board', Object.keys(AMENITY).filter((a) => has.some((h) => h.includes(a))).map((a) => row(
    `<span class="pq2-compare__amenity"><span class="icon pq2-icon--${a}" aria-hidden="true"></span>${AMENITY[a]}</span>`,
    has.map((h) => (h.includes(a) ? `<span class="pq2-compare__yes"><span class="icon icon--check" aria-hidden="true"></span>Yes</span>`
      : `<span class="pq2-compare__no"><span aria-hidden="true">—</span>${sr('No')}</span>`)))));
}

function priceRows() {
  const save = columns.map((o) => Math.max(0, (o.airlinePrice || 0) - o.price));
  return group('Price per traveler', [
    row('Airline price', columns.map((o) => (o.airlinePrice ? fmt(o.airlinePrice) : '—'))),
    row('You save', save.map((v) => (v ? `<span class="pq2-compare__save">${fmt(v)}</span>` : '—')), bestOf(save, 'Biggest saving', true)),
    row(`Total for ${REQUEST.pax} adults`, columns.map((o) => fmt(o.price * REQUEST.pax))),
  ]);
}

// The column head: why it is here and the airline; then the price and «Review & Book». The list puts another option in.
const pickerHtml = (o, i) => `<div class="input pq2-compare__pick"><div class="input__field"><select class="input__control" aria-label="Change option in column ${i + 1}" data-column="${i}">${[...options].sort((a, b) => a.rank - b.rank).map((x) => `<option value="${x.id}"${x === o ? ' selected' : ''}>${esc(airlinesOf(x))} · ${fmt(x.price)}</option>`).join('')}</select><span class="input__icon icon icon--arrow-drop-down" aria-hidden="true"></span></div></div>`;

function compareHtml() {
  const prices = bestOf(columns.map((o) => o.price), 'Lowest price');
  const head = `<thead>
    <tr><td class="pq2-compare__corner"></td>${columns.map((o, i) => `<th scope="col"><span class="pq2-compare__labels">${labelsOf(o).map(([l, type]) => `<span class="tag tag--sm ${type}">${esc(l)}</span>`).join('')}</span><span class="pq2-compare__airline">${logoHtml(o.out.code)}<span class="pq2-compare__name">${esc(airlinesOf(o))}</span></span></th>`).join('')}</tr>
    <tr class="pq2-compare__deal"><td class="pq2-compare__corner">Per traveler, ${TRIP}</td>${columns.map((o, i) => `<td><p class="pq2-compare__price"><span class="pq2-compare__amount">${fmt(o.price)}</span> <span class="pq2-compare__note">${fmt(o.price * REQUEST.pax)} total</span>${prices[i]}</p><a class="button button--sm pq2-compare__book" href="#" aria-label="Review & Book: ${esc(airlinesOf(o))}, ${fmt(o.price)} per traveler"><span class="button__label">Review &amp; Book</span><span class="button__icon icon icon--chevron-right" aria-hidden="true"></span></a></td>`).join('')}</tr>
  </thead>`;
  // Changing a column comes under the sticky heads: it is secondary, and the heads stay short.
  const picks = `<tbody><tr class="pq2-compare__picks"><th scope="row">Change option</th>${columns.map((o, i) => `<td>${pickerHtml(o, i)}</td>`).join('')}</tr></tbody>`;
  return `<table class="pq2-compare" aria-labelledby="compare-title">${head}${picks}${legRows(FLIGHTS[flight])}${boardRows(FLIGHTS[flight])}${priceRows()}</table>`;
}

const banner = document.querySelector('.pq2-compare-banner');
const compareBody = document.getElementById('compare-table');
const renderCompare = () => { compareBody.innerHTML = compareHtml(); };
// The flight tabs (tabs.js): all of them control the one table, which shows the chosen flight; the price is the trip's.
if (FLIGHTS.length > 1) {
  document.querySelector('.pq2-compare-dialog__bar').insertAdjacentHTML('afterbegin', `<div class="tabs__list pq2-compare-dialog__flights" role="tablist" aria-label="Flights">${FLIGHTS.map((f, i) => `<button class="tabs__tab" type="button" role="tab" id="compare-flight-${i}" aria-selected="${i === 0}" aria-controls="compare-table"${i ? ' tabindex="-1"' : ''} data-flight="${i}">${cityOf(f.from)} ${arrow} ${cityOf(f.to)}</button>`).join('')}</div>`);
  compareBody.setAttribute('role', 'tabpanel');
  compareBody.setAttribute('aria-labelledby', 'compare-flight-0');
}
document.addEventListener('tabs-change', (event) => {
  const { tab } = event.detail;
  if (!tab.closest('.pq2-compare-dialog')) return;
  compareBody.hidden = false;
  compareBody.setAttribute('aria-labelledby', tab.id);
  flight = Number(tab.dataset.flight);
  renderCompare();
});
if (columns.length > 1) renderCompare();

// Another option in a column; one already shown elsewhere swaps places. The focus stays on the same list.
document.addEventListener('change', (event) => {
  const select = event.target.closest('.pq2-compare__pick select');
  if (select) {
    const i = Number(select.dataset.column), o = options.find((x) => x.id === Number(select.value)), j = columns.indexOf(o);
    if (j >= 0) columns[j] = columns[i];
    columns[i] = o;
    renderCompare();
    compareBody.querySelector(`select[data-column="${i}"]`).focus();
  } else if (event.target.id === 'compare-diff') {
    diffOnly = event.target.checked;
    renderCompare();
  }
});

// ---------- The page ----------

document.getElementById('options-title').textContent = `${plural(options.length, 'flight option')} for your trip`;

const list = document.getElementById('options-list');
const panel = document.getElementById('options-panel');
// The price with «Review & Book» keeps its place when the card opens: closed, its column stretches to the summary's
// height (price at the top, the button at the bottom); open, it is sticky and would shrink to its content. So it keeps
// the summary's height: measured here, kept up to date as the summary changes (width, fonts).
const keepDeal = new ResizeObserver((entries) => {
  for (const { target } of entries) target.closest('.offer').querySelector('.pq2-offer__deal').style.minHeight = `${target.offsetHeight}px`;
});
// The price of an open card sticks under the sticky filters: their top, their height, the strip under them, and the
// same space again (the filters' top is space.component.py.sm, read from the page).
const filters = document.querySelector('.pq2-tabs');
const placeDeals = () => {
  const top = `${filters.offsetHeight + 3 * parseFloat(getComputedStyle(filters).top)}px`;
  for (const deal of list.querySelectorAll('.pq2-offer__deal')) deal.style.top = top;
};
new ResizeObserver(placeDeals).observe(filters);
const render = (id) => {
  keepDeal.disconnect();
  list.innerHTML = FILTERS.find((f) => f.id === id).rows.map(cardHtml).join('');
  for (const main of list.querySelectorAll('.offer__main')) keepDeal.observe(main);
  placeDeals();
  banner.hidden = id !== 'all' || columns.length < 2;
};

document.querySelector('.pq2-tabs').innerHTML = FILTERS.map(({ id, name, note }, i) => `<button class="pq2-tabs__tab" type="button" role="tab" id="filter-${id}" aria-selected="${i === 0}" aria-controls="options-panel"${i ? ' tabindex="-1"' : ''} data-filter="${id}"><span class="pq2-tabs__name">${name}<span class="icon icon--check" aria-hidden="true"></span></span><span class="pq2-tabs__note">${note}</span></button>`).join('')
  + '<span class="pq2-tabs__thumb" aria-hidden="true"></span>';
// The thumb under the chosen filter: its place, width and corners (the first and the last tab are rounded outside).
// Placed at once on load, then it slides (data-ready turns the move on after the first frame).
const thumb = filters.querySelector('.pq2-tabs__thumb');
const placeThumb = () => {
  const tab = filters.querySelector('[role="tab"][aria-selected="true"]');
  thumb.style.translate = `${tab.offsetLeft}px 0`;
  thumb.style.width = `${tab.offsetWidth}px`;
  thumb.style.borderRadius = getComputedStyle(tab).borderRadius;
};
placeThumb();
requestAnimationFrame(() => requestAnimationFrame(() => filters.setAttribute('data-ready', '')));
new ResizeObserver(placeThumb).observe(filters);
panel.setAttribute('aria-labelledby', `filter-${FILTERS[0].id}`);
render(FILTERS[0].id);

// All the filters control one panel: tabs.js hides the panels of the tabs not chosen, so the panel is shown again here.
document.addEventListener('tabs-change', (event) => {
  const { tab } = event.detail;
  if (!tab.closest('.pq2-tabs')) return;
  placeThumb();
  panel.hidden = false;
  panel.setAttribute('aria-labelledby', tab.id);
  // Chosen while the filters are stuck: the new list starts right under them, not in its middle.
  const stuck = filters.getBoundingClientRect().top <= parseFloat(getComputedStyle(filters).top);
  render(tab.dataset.filter);
  if (stuck) window.scrollTo({ top: panel.getBoundingClientRect().top + window.scrollY - filters.offsetHeight - 3 * parseFloat(getComputedStyle(filters).top) });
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
