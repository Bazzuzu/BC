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
  return `<li data-id="${o.id}"><article class="offer pq2-offer" aria-label="${esc(name)}">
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
      <div class="pq2-offer__more">
        <p class="pq2-offer__almost">Almost right?</p>
        <button class="button button--text-brand" type="button" aria-haspopup="dialog" aria-controls="change-dialog" data-offer="${o.id}" aria-label="Like this, but…: tell Dana what to change about ${esc(name)}"><span class="button__label">Like this, but…</span><span class="button__icon icon icon--chevron-right" aria-hidden="true"></span></button>
      </div>
    </div>
  </article></li>`;
}

// ---------- Compare (on All): the options side by side, in a dialog ----------
// Figma: auto-PQ, Compare, Version 1 (node 184:4198). Columns: at first Recommended, Lowest price and Fastest
// (the roles below). Over each column — a list to put another option in its place (one already in another column swaps
// places with it); the flight tabs and the lists stay on top while the rest scrolls.
// Then each option in short: its tags (as on its card), the price, the airline, «Review & Book». Then the chosen flight
// (Flight details) and what its cabin has (Amenities): values only, in rows — the row says what it is to screen readers.
// The best value of a row has a check, and its word («Fastest») where the value alone does not say it.

// The three roles of the columns at first: Recommended (the expert's first pick), Lowest price, Fastest. An option that
// already has a column keeps it: the next one of that role takes the place — the next cheapest, the next fastest
// («Next fastest»), the expert's next pick; a page of fewer options has fewer columns.
const byRank = (a, b) => a.rank - b.rank;
const byTime = (a, b) => tripTime(a) - tripTime(b) || byPrice(a, b);
const ROLES = [['Recommended', byRank], ['Lowest price', byPrice], ['Fastest', byTime]];
const roleOf = new Map(); // option → the role of its column at first, when it is not the first of that role
let columns = ROLES.reduce((cols, [role, order]) => {
  const sorted = [...options].sort(order);
  const o = sorted.find((x) => !cols.includes(x));
  if (o && o !== sorted[0]) roleOf.set(o, `Next ${role.toLowerCase()}`);
  return o ? [...cols, o] : cols;
}, []);
// The tags of a column: the roles the option is first in (one option can be both the lowest price and the fastest) or
// the role it took at first («Next fastest»), then the other tags of its card.
const ROLE_WORDS = ROLES.map(([role]) => role);
const tagsOf = (o) => {
  const firsts = ROLES.filter(([, order]) => [...options].sort(order)[0] === o).map(([role]) => role);
  const roles = firsts.length ? firsts : roleOf.has(o) ? [roleOf.get(o)] : [];
  return [...roles.map((r) => ['tag--positive', r]), ...badges(o).filter(([, label]) => !ROLE_WORDS.includes(label))];
};

// The flights of the trip, in order: one way — one, round trip — two, multi-city — as many as in the request
// (REQUEST.flights: [{ key, from, to, date }], each option then carries a leg under each key). More than one — tabs
// over the table, one flight at a time; one — no tabs.
const FLIGHTS = REQUEST.flights || [
  { key: 'out', from: REQUEST.from, to: REQUEST.to, date: REQUEST.out },
  ...(REQUEST.back ? [{ key: 'back', from: REQUEST.to, to: REQUEST.from, date: REQUEST.back }] : []),
];
let flight = 0;
const cityOf = (codes) => esc(PLACE[codes[0]][0]);

const sr = (text) => `<span class="pq2-sr">${text}</span>`;
const arrow = `<span aria-hidden="true">→</span>${sr('to')}`;
const check = '<span class="icon icon--check pq2-compare__check" aria-hidden="true"></span>';
const minutesOf = (dur) => dur.match(/(\d+)h (\d+)m/).slice(1).reduce((h, m) => h * 60 + Number(m));
// The best value of a row (the lowest, or the highest with most), only when the values differ: a check, and the word —
// shown («6h 55m · Fastest») or, when the value says it already («Nonstop»), for screen readers only.
const bestOf = (values, word, { most = false, show = true } = {}) => {
  const top = most ? Math.max(...values) : Math.min(...values);
  return values.map((v) => (values.some((x) => x !== top) && v === top
    ? `${show ? ` · <span class="pq2-best">${word}</span>` : sr(`, ${word}`)}${check}` : ''));
};
// The table is laid out by a grid (the columns of the lists and of the options keep a wider gap than the rows of
// values, as in Figma), so its parts carry their roles: a table's display other than table drops them in some browsers.
// A row: the label (for screen readers only), the cells, the best marks; every second row of a group on a stripe.
const row = (label, cells, marks = []) => `<tr role="row"><th scope="row" role="rowheader" class="pq2-sr">${label}</th>${cells.map((c, i) => `<td role="cell">${c}${marks[i] || ''}</td>`).join('')}</tr>`;
const stripe = (rows) => rows.map((r, i) => (i % 2 ? r : r.replace('<tr role="row">', '<tr role="row" class="pq2-compare__stripe">')));
const group = (title, rows) => `<tbody role="rowgroup"><tr role="row" class="pq2-compare__group"><th scope="rowgroup" role="rowheader" colspan="${columns.length + 1}">${title}</th></tr>${rows.join('')}</tbody>`;
const shiftWords = (s) => `${plural(Math.abs(s), 'day')} ${s > 0 ? 'later' : 'earlier'}`;
const layovers = (segs) => segs.slice(0, -1).map((g, i) => ({ at: g.to,
  wait: clock(segs[i + 1].dep) + segs[i + 1].day * 1440 - clock(g.arr) - g.arrDay * 1440 }));
// One value per flight of the leg: one — as is; more — a numbered list, in the order of the flights.
const perFlight = (list) => (list.length === 1 ? esc(list[0]) : `<ol class="pq2-compare__list">${list.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>`);

// The rows of one flight of the trip.
function legRows(f) {
  const legs = columns.map((o) => o[f.key]);
  const segs = legs.map(segmentsOf);
  return group('Flight details', stripe([
    row('Date', legs.map((l) => (l.shift ? `<span class="pq2-changed">${day(f.date, l.shift)}</span> · ${shiftWords(l.shift)}` : day(f.date, 0)))),
    row('Time', legs.map((l) => `${esc(l.dep)} ${arrow} ${esc(l.arr)}${l.plus ? ` +${l.plus}${sr(' day')}` : ''}`)),
    row('Duration', legs.map((l) => esc(l.dur)), bestOf(legs.map((l) => minutesOf(l.dur)), 'Fastest')),
    row('Route', segs.map((ss) => [ss[0].from, ...ss.map((g) => g.to)].map((c, i, all) => {
      const changed = (i === 0 && !f.from.includes(c)) || (i === all.length - 1 && !f.to.includes(c));
      return changed ? `<span class="pq2-changed">${c}</span>` : c;
    }).join(` ${arrow} `))),
    row('Stops', segs.map((ss) => (ss.length === 1 ? 'Nonstop' : [plural(ss.length - 1, 'stop'), ...layovers(ss).map((w) => `${hours(w.wait)} in ${esc(PLACE[w.at][0])}${f.key === 'back' && PRECLEARANCE.includes(w.at) ? ' · US preclearance' : ''}`)].join(' · '))),
      bestOf(segs.map((ss) => ss.length), 'Fewest stops', { show: false })),
    row('Aircraft', segs.map((ss) => perFlight(ss.map((g) => g.plane)))),
    row('Cabin', segs.map((ss) => perFlight([...new Set(ss.map((g) => g.cabin))]))),
  ]));
}

// Amenities: what the cabin of the long flight of this flight of the trip has; each — its name, then a row of yes / no.
function boardRows(f) {
  const main = (l) => segmentsOf(l).reduce((a, b) => (minutesOf(b.dur) > minutesOf(a.dur) ? b : a));
  const has = columns.map((o) => CABIN[main(o[f.key]).cabin] || []);
  return group('Amenities', Object.keys(AMENITY).filter((a) => has.some((h) => h.includes(a))).map((a) => `<tr class="pq2-compare__name" aria-hidden="true"><td colspan="${columns.length + 1}">${AMENITY[a]}</td></tr>${
    row(AMENITY[a], has.map((h) => (h.includes(a) ? `Yes${check}` : `<span aria-hidden="true">—</span>${sr('No')}`))).replace('<tr role="row">', '<tr role="row" class="pq2-compare__stripe">')}`));
}

// Over each column: the list of the page's options — it names the column (its column head).
const pickerHtml = (o, i) => `<div class="input input--lg pq2-compare__pick"><div class="input__field"><select class="input__control" aria-label="Option in column ${i + 1}" data-column="${i}">${[...options].sort((a, b) => a.rank - b.rank).map((x) => `<option value="${x.id}"${x === o ? ' selected' : ''}>${esc(airlinesOf(x))} · ${fmt(x.price)}</option>`).join('')}</select><span class="input__icon icon icon--arrow-drop-down" aria-hidden="true"></span></div></div>`;

// Each option in short: the tags of its card, the price per traveler and the total, the airline's logo, «Review & Book».
const dealHtml = (o) => `<ul class="pq2-compare__tags" aria-label="Tags">${tagsOf(o).map(([type, label]) => `<li class="tag tag--sm ${type}">${esc(label)}</li>`).join('')}</ul>
  <div class="pq2-compare__price"><p><span class="pq2-compare__amount">${fmt(o.price)}</span>${sr(' per traveler')}<span class="pq2-compare__total">${fmt(o.price * REQUEST.pax)} total for ${plural(REQUEST.pax, 'adult')}</span></p>${logoHtml(o.out.code)}</div>
  <a class="button button--sm pq2-compare__book" href="#" aria-label="Review & Book: ${esc(airlinesOf(o))}, ${fmt(o.price)} per traveler"><span class="button__label">Review &amp; Book</span><span class="button__icon icon icon--chevron-right" aria-hidden="true"></span></a>`;

function compareHtml() {
  const head = `<thead role="rowgroup"><tr role="row"><td role="cell" class="pq2-sr"></td>${columns.map((o, i) => `<th scope="col" role="columnheader">${pickerHtml(o, i)}</th>`).join('')}</tr></thead>`;
  const deals = `<tbody role="rowgroup"><tr role="row" class="pq2-compare__deal"><th scope="row" role="rowheader" class="pq2-sr">Price</th>${columns.map((o) => `<td role="cell">${dealHtml(o)}</td>`).join('')}</tr></tbody>`;
  return `<table class="pq2-compare" role="table" aria-labelledby="compare-title">${head}${deals}${legRows(FLIGHTS[flight])}${boardRows(FLIGHTS[flight])}</table>`;
}

const banner = document.querySelector('.pq2-compare-banner');
const compareBody = document.getElementById('compare-table');
const renderCompare = () => { compareBody.innerHTML = compareHtml(); };
// The flight tabs (tabs.js): all of them control the one table, which shows the chosen flight; the price is the trip's.
if (FLIGHTS.length > 1) {
  document.querySelector('.pq2-compare-dialog__bar').insertAdjacentHTML('afterbegin', `<div class="tabs__list pq2-compare-dialog__flights" role="tablist" aria-label="Flights">${FLIGHTS.map((f, i) => `<button class="tabs__tab" type="button" role="tab" id="compare-flight-${i}" aria-selected="${i === 0}" aria-controls="compare-table"${i ? ' tabindex="-1"' : ''} data-flight="${i}">${cityOf(f.from)} ${arrow} ${cityOf(f.to)}</button>`).join('')}</div>`);
  compareBody.setAttribute('role', 'tabpanel');
  compareBody.setAttribute('aria-labelledby', 'compare-flight-0');
} else document.querySelector('.pq2-compare-dialog__bar').hidden = true;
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
  if (!select) return;
  const i = Number(select.dataset.column), o = options.find((x) => x.id === Number(select.value)), j = columns.indexOf(o);
  if (j >= 0) columns[j] = columns[i];
  columns[i] = o;
  renderCompare();
  compareBody.querySelector(`select[data-column="${i}"]`).focus();
});

// ---------- Reply with changes / Like this, but… (Figma: auto-PQ, Reply with changes, node 205:5312) ----------
// One dialog, two openers. «Reply with changes» next to Dana — about all the options (Figma: node 208:5997): «What
// should we change?», an empty field with an example in the placeholder, every suggestion. «Like this, but…» under an
// open card — about that option: its airline in the title, the price and the stops under it, the field begins «Like
// British Airways, but…», only the suggestions that fit it: «Nonstop only» — with a stop, «Lowest price» — not the
// cheapest, «Other dates or times» — always. The suggestions add their words to the text and take them away on a
// second press (aria-pressed). «Send to Dana» looks disabled (aria-disabled, the reason in its description) until
// something is written after the beginning; pressed anyway — the error under the field and the focus in it.
// «Send to Dana» checks that something was added to the beginning; then it says «Sent to Dana» and the dialog stays
// open until it is closed. Sending is a stub: the experiment has no back end.
const changeDialog = document.getElementById('change-dialog');
const changeForm = changeDialog.querySelector('form');
const changeText = changeDialog.querySelector('textarea');
const changeHint = document.getElementById('change-hint');
const changeSend = changeDialog.querySelector('.pq2-change__send');
const HINT = changeHint.textContent;
let changeStart = '';
const stopsOf2 = (o) => [o.out, o.back].filter(Boolean).map((l) => segmentsOf(l).length - 1);
function setChangeError(message) {
  changeHint.textContent = message || HINT;
  if (message) changeText.setAttribute('aria-invalid', 'true'); else changeText.removeAttribute('aria-invalid');
}
let changeSent = false;
const changeAdded = () => (changeText.value.startsWith(changeStart) ? changeText.value.slice(changeStart.length) : changeText.value).trim();
// The button: sent — «Sent to Dana» with a check; nothing written yet — disabled look, the reason in its description.
function updateSend() {
  const empty = !changeAdded();
  changeSend.querySelector('.button__label').textContent = changeSent ? 'Sent to Dana' : 'Send to Dana';
  changeSend.querySelector('.button__icon').className = `button__icon icon ${changeSent ? 'icon--check' : 'pq2-icon--send'}`;
  if (changeSent || empty) changeSend.setAttribute('aria-disabled', 'true'); else changeSend.removeAttribute('aria-disabled');
  if (!changeSent && empty) changeSend.setAttribute('aria-describedby', 'change-send-why'); else changeSend.removeAttribute('aria-describedby');
}
function setSent(sent) {
  changeSent = sent;
  updateSend();
  changeDialog.querySelector('.pq2-change__status').textContent = sent ? 'Sent to Dana. Dana will email new options by 4:30 PM ET.' : '';
}
changeDialog.addEventListener('modal-open', () => {
  const o = options.find((x) => x.id === Number(changeDialog.opener.dataset.offer));
  const cheapestPrice = Math.min(...options.map((x) => x.price));
  let fitsOf = { nonstop: true, price: true, dates: true };
  if (o) {
    const stops = stopsOf2(o);
    const stopsText = stops.every((n) => n === 0) ? 'Nonstop' : stops.every((n) => n === stops[0]) ? `${plural(stops[0], 'stop')} each way` : stops.map((n, i) => `${n ? plural(n, 'stop') : 'nonstop'} ${i ? 'back' : 'out'}`).join(', ');
    changeStart = `Like ${airlinesOf(o)}, but…`;
    document.getElementById('change-title').textContent = changeStart;
    document.getElementById('change-text').textContent = `${fmt(o.price)} per traveler · ${stopsText}. Your current options stay on the page.`;
    fitsOf = { nonstop: stops.some((n) => n > 0), price: o.price > cheapestPrice, dates: true };
  } else {
    changeStart = '';
    document.getElementById('change-title').textContent = 'What should we change?';
    document.getElementById('change-text').textContent = 'Your current options stay on the page.';
  }
  changeText.value = changeStart;
  changeText.placeholder = o ? '' : 'e.g. land before 10 AM, or keep it under $3,000';
  for (const chip of changeDialog.querySelectorAll('.pq2-chip')) {
    const fits = fitsOf[chip.dataset.fits];
    chip.hidden = !fits;
    chip.setAttribute('aria-pressed', 'false');
    chip.querySelector('.icon').className = 'icon icon--plus';
  }
  setChangeError('');
  setSent(false);
});
// The focus goes to the end of the text, ready to type.
changeDialog.addEventListener('modal-opened', () => {
  changeText.focus();
  changeText.setSelectionRange(changeText.value.length, changeText.value.length);
});
// A suggestion: its words after the beginning («Like British Airways, but… nonstop only, other dates or times»).
changeDialog.addEventListener('click', (event) => {
  const chip = event.target.closest('.pq2-chip');
  if (!chip) return;
  const words = chip.dataset.words;
  const on = chip.getAttribute('aria-pressed') !== 'true';
  chip.setAttribute('aria-pressed', String(on));
  chip.querySelector('.icon').className = `icon ${on ? 'icon--check' : 'icon--plus'}`;
  const parts = changeText.value.slice(changeStart.length).split(',').map((x) => x.trim()).filter(Boolean);
  const next = on ? [...parts, words] : parts.filter((x) => x !== words);
  // Without a beginning («Reply with changes») the text starts with a capital: «Nonstop only, a lower price».
  const added = next.join(', ');
  changeText.value = changeStart ? `${changeStart}${added ? ` ${added}` : ''}` : added.charAt(0).toUpperCase() + added.slice(1);
  setSent(false);
  if (on) setChangeError('');
});
changeText.addEventListener('input', () => {
  setSent(false);
  if (changeAdded()) setChangeError('');
});
changeForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (changeSent) return;
  if (!changeAdded()) {
    setChangeError('Tell Dana what to change: the price, the dates, the stops or the airline');
    changeText.focus();
    return;
  }
  setSent(true);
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

// The list changes with the filter: «fade through» (Material) with FLIP. The options that leave — and the Compare banner
// when it leaves All — fade out (motion.duration.fast, easing exit); then an option in both lists moves from its old
// place to the new one (motion.duration.slow, easing move), a new option — and the banner on All — fades in rising by
// space.component.gap.md (slow, easing enter), and the panel's height follows instead of jumping, so the page below it
// moves along. Places are measured from the top of the panel: scrolling back under the stuck filters is not animated.
// A new choice mid-way starts from where everything is on screen. prefers-reduced-motion — the list just changes.
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const token = (name) => getComputedStyle(panel).getPropertyValue(name).trim();
const msOf = (name) => parseFloat(token(name)) * (token(name).endsWith('ms') ? 1 : 1000);
const placeOf = (el) => el.getBoundingClientRect().top - panel.getBoundingClientRect().top;
const hasBanner = (id) => id === 'all' && columns.length > 1;
let turn = 0;
async function renderMoving(id) {
  if (reduceMotion.matches) { render(id); return; }
  const mine = ++turn;
  const next = new Set(FILTERS.find((f) => f.id === id).rows.map((o) => String(o.id)));
  const leaving = [...list.children].filter((li) => !next.has(li.dataset.id));
  if (!banner.hidden && !hasBanner(id)) leaving.push(banner);
  const out = { duration: msOf('--motion-duration-fast'), easing: token('--motion-easing-exit'), fill: 'forwards' };
  await Promise.all(leaving.map((el) => el.animate({ opacity: [getComputedStyle(el).opacity, 0] }, out).finished.catch(() => {})));
  if (mine !== turn) return;
  banner.getAnimations().forEach((a) => a.cancel());
  const before = new Map([...list.children].map((li) => [li.dataset.id, placeOf(li)]));
  const hadBanner = !banner.hidden;
  const fromHeight = panel.getBoundingClientRect().height;
  panel.getAnimations().forEach((a) => a.cancel());
  render(id);
  const toHeight = panel.getBoundingClientRect().height;
  const slow = msOf('--motion-duration-slow'), move = token('--motion-easing-move'), enter = token('--motion-easing-enter');
  const fadeIn = (el) => el.animate({ opacity: [0, 1], translate: [`0 ${token('--space-component-gap-md')}`, '0 0'] }, { duration: slow, easing: enter });
  if (!banner.hidden && !hadBanner) fadeIn(banner);
  for (const li of list.children) {
    const was = before.get(li.dataset.id);
    if (was === undefined) { fadeIn(li); continue; }
    const dy = was - placeOf(li);
    if (Math.round(dy)) li.animate({ translate: [`0 ${dy}px`, '0 0'] }, { duration: slow, easing: move });
  }
  if (Math.round(fromHeight) !== Math.round(toHeight)) {
    panel.style.overflowY = 'clip';
    const grow = panel.animate({ height: [`${fromHeight}px`, `${toHeight}px`] }, { duration: slow, easing: move });
    grow.onfinish = grow.oncancel = () => { if (!panel.getAnimations().length) panel.style.overflowY = ''; };
  }
}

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
  renderMoving(tab.dataset.filter);
  if (stuck) window.scrollTo({ top: panel.getBoundingClientRect().top + window.scrollY - filters.offsetHeight - 3 * parseFloat(getComputedStyle(filters).top) });
});

// The site menu links to the variants of the page; the current one is marked.
for (const link of document.querySelectorAll('#site-nav [data-variant]')) {
  if (link.dataset.variant === variant) link.setAttribute('aria-current', 'page');
}

// «See full details» — a disclosure: the expert's note and the flights of the trip open under the button, inside the card;
// the button becomes «Hide details». Motion as on the filters: the card's height follows (motion.duration.slow, easing
// move, the card clips what is not in yet); opening, the details fade in rising by space.component.gap.md (easing
// enter); closing, they fade out (motion.duration.fast, easing exit) while the card shrinks, and are hidden at the end.
// The price block moves with them (FLIP): open, it sticks under the filters — when the card's top is above the screen
// it glides down there instead of jumping; closing, it lets go at once (data-closing) and glides back to the top of the
// card. A press mid-way starts from where things are on screen. prefers-reduced-motion — the details just show or hide.
const toggleDetails = (card, details, open) => {
  const deal = card.querySelector('.pq2-offer__deal');
  const ours = (el, id) => el.getAnimations().filter((a) => a.id === id);
  const from = card.getBoundingClientRect().height, dealFrom = deal.getBoundingClientRect().top;
  ours(card, 'details-height').forEach((a) => a.cancel());
  ours(deal, 'details-deal').forEach((a) => a.cancel());
  details.getAnimations().forEach((a) => a.cancel());
  card.toggleAttribute('data-closing', !open);
  details.hidden = !open;
  const to = card.getBoundingClientRect().height;
  details.hidden = false;
  if (reduceMotion.matches) { card.removeAttribute('data-closing'); details.hidden = !open; return; }
  const slow = msOf('--motion-duration-slow'), move = token('--motion-easing-move');
  const dy = dealFrom - deal.getBoundingClientRect().top;
  if (Math.round(dy)) deal.animate({ translate: [`0 ${dy}px`, '0 0'] }, { duration: slow, easing: move }).id = 'details-deal';
  card.style.overflowY = 'clip';
  const grow = card.animate({ height: [`${from}px`, `${to}px`] }, { duration: slow, easing: move });
  grow.id = 'details-height';
  if (open) details.animate({ opacity: [0, 1], translate: [`0 ${token('--space-component-gap-md')}`, '0 0'] }, { duration: slow, easing: token('--motion-easing-enter') });
  else details.animate({ opacity: [getComputedStyle(details).opacity, 0] }, { duration: msOf('--motion-duration-fast'), easing: token('--motion-easing-exit'), fill: 'forwards' });
  grow.onfinish = () => {
    card.style.overflowY = '';
    if (!open) { details.hidden = true; card.removeAttribute('data-closing'); details.getAnimations().forEach((a) => a.cancel()); }
  };
  grow.oncancel = () => { if (!ours(card, 'details-height').length) card.style.overflowY = ''; };
};
document.addEventListener('click', (event) => {
  const button = event.target.closest('.offer__why > .button');
  if (!button) return;
  const open = button.getAttribute('aria-expanded') !== 'true';
  button.setAttribute('aria-expanded', open);
  toggleDetails(button.closest('.offer'), document.getElementById(button.getAttribute('aria-controls')), open);
  button.querySelector('.button__label').textContent = open ? 'Hide details' : 'See full details';
  const icon = button.querySelector('.icon');
  icon.classList.toggle('icon--expand-less', open);
  icon.classList.toggle('icon--expand-more', !open);
});
