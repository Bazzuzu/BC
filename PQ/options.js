// Options page — an experiment outside the design system (see options.html). The list logic is described in
// options-logic.md: the groups, tags and tabs are worked out here from the request and the options, not written by hand.
// Three variants of the page (?variant=min | mid | max, links in the site menu) show 3, 6 or 10 of the same options.
// «Why this option» opens the note inside the card (Figma: Untitled, FlightSegment, node 12:1692; open — 14:2058).
// tabs.js sends tabs-change; menu.js and dropdown.js run the sort menu and the site menu.

// The traveler's request. from / to — the airports they named (a whole city, "New York, all airports", would list all
// of them). Date Flexibility does not change the groups: any other date is Alternate dates (options-logic.md).
const REQUEST = { from: ['JFK'], to: ['LHR'], out: [2027, 0, 14], back: [2027, 0, 21], pax: 2 };

// The options the expert found, in the expert's order (rank). A flight's shift — days from the requested date.
// All flights, prices and notes are example values.
const OPTIONS = [
  { id: 1, rank: 1, price: 3540,
    out: { code: 'BA', dep: '6:25 PM', from: 'JFK', arr: '6:35 AM', plus: 1, to: 'LHR', dur: '7h 10m', stops: 'Nonstop' },
    back: { code: 'BA', dep: '11:15 AM', from: 'LHR', arr: '2:10 PM', to: 'JFK', dur: '7h 55m', stops: 'Nonstop' },
    note: 'The lowest-priced nonstop on a single ticket from JFK on your exact dates. A suite with a door overnight to London, and a daytime flight home, so no second night on a plane.' },
  { id: 2, rank: 2, price: 3890, facts: 'Operated by Delta Air Lines',
    out: { code: 'VS', dep: '10:00 PM', from: 'JFK', arr: '9:40 AM', plus: 1, to: 'LHR', dur: '6h 40m', stops: 'Nonstop' },
    back: { code: 'VS', dep: '4:00 PM', from: 'LHR', arr: '7:00 PM', to: 'JFK', dur: '8h 00m', stops: 'Nonstop' },
    note: 'The quickest trip: 14h 40m in the air for both flights. The late departure leaves you a full working day before you fly.' },
  { id: 3, rank: 3, price: 3290,
    out: { code: 'AF', dep: '5:30 PM', from: 'JFK', arr: '8:50 AM', plus: 1, to: 'LHR', dur: '10h 20m', stops: '1 stop · CDG', stop: true },
    back: { code: 'AF', dep: '10:00 AM', from: 'LHR', arr: '3:55 PM', to: 'JFK', dur: '10h 55m', stops: '1 stop · CDG', stop: true },
    note: 'One stop in Paris each way on your exact dates, for $250 less per traveler than our pick.' },
  { id: 4, rank: 4, price: 3260,
    out: { code: 'EI', dep: '6:05 PM', from: 'JFK', arr: '8:40 AM', plus: 1, to: 'LHR', dur: '9h 35m', stops: '1 stop · DUB', stop: true },
    back: { code: 'EI', dep: '9:30 AM', from: 'LHR', arr: '3:20 PM', to: 'JFK', dur: '10h 50m', stops: '1 stop · DUB', stop: true },
    note: 'One short stop in Dublin each way. On the way home you clear US immigration in Dublin and land at JFK as a domestic arrival.' },
  { id: 5, rank: 5, price: 3300, facts: 'Back operated by British Airways',
    out: { code: 'AA', shift: -1, dep: '6:00 PM', from: 'JFK', arr: '6:00 AM', plus: 1, to: 'LHR', dur: '7h 00m', stops: 'Nonstop' },
    back: { code: 'AA', dep: '9:55 AM', from: 'LHR', arr: '12:55 PM', to: 'JFK', dur: '8h 00m', stops: 'Nonstop' },
    note: 'Out a day earlier and home on your date. Nonstop both ways, for $240 less per traveler than our pick.' },
  { id: 6, rank: 6, price: 3180,
    out: { code: 'UA', dep: '9:00 PM', from: 'EWR', arr: '9:05 AM', plus: 1, to: 'LHR', dur: '7h 05m', stops: 'Nonstop' },
    back: { code: 'UA', dep: '12:25 PM', from: 'LHR', arr: '3:35 PM', to: 'EWR', dur: '8h 10m', stops: 'Nonstop' },
    note: 'If you can fly from Newark: nonstop both ways on your dates, for $360 less per traveler than our pick. Every seat has direct aisle access.' },
  { id: 7, rank: 7, price: 3020,
    out: { code: 'VS', shift: 2, dep: '7:30 PM', from: 'JFK', arr: '7:25 AM', plus: 1, to: 'LHR', dur: '6h 55m', stops: 'Nonstop' },
    back: { code: 'VS', shift: 2, dep: '11:40 AM', from: 'LHR', arr: '2:40 PM', to: 'JFK', dur: '8h 00m', stops: 'Nonstop' },
    note: 'Two days later both ways, nonstop, for $520 less per traveler than our pick.' },
  { id: 8, rank: 8, price: 2890,
    out: { code: 'B6', dep: '7:00 PM', from: 'JFK', arr: '7:05 AM', plus: 1, to: 'LGW', dur: '7h 05m', stops: 'Nonstop' },
    back: { code: 'B6', dep: '11:45 AM', from: 'LGW', arr: '2:55 PM', to: 'JFK', dur: '8h 10m', stops: 'Nonstop' },
    note: 'A Mint suite with a closing door, into Gatwick, for $650 less per traveler than our pick. Trains reach London Victoria in about 30 minutes.' },
  { id: 9, rank: 9, price: 3100, facts: 'Out operated by Virgin Atlantic',
    out: { code: 'DL', shift: -2, dep: '9:30 PM', from: 'JFK', arr: '9:35 AM', plus: 1, to: 'LHR', dur: '7h 05m', stops: 'Nonstop' },
    back: { code: 'DL', shift: -2, dep: '10:40 AM', from: 'LHR', arr: '1:40 PM', to: 'JFK', dur: '8h 00m', stops: 'Nonstop' },
    note: 'Two days earlier both ways, nonstop, for $440 less per traveler than our pick.' },
  { id: 10, rank: 10, price: 2760,
    out: { code: 'UA', shift: 2, dep: '6:10 PM', from: 'EWR', arr: '6:20 AM', plus: 1, to: 'LHR', dur: '7h 10m', stops: 'Nonstop' },
    back: { code: 'UA', shift: 2, dep: '8:45 AM', from: 'LHR', arr: '11:55 AM', to: 'EWR', dur: '8h 10m', stops: 'Nonstop' },
    note: 'The lowest price we found: from Newark, two days later both ways, for $780 less per traveler than our pick.' },
];

// The variants of the page: which options each one shows (the menu links to them).
const VARIANTS = { min: [1, 2, 4], mid: [1, 4, 5, 6, 7, 9], max: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] };

// Airlines by code: the name (the logo's alt text and the airline line of the card) and the logo. «Operated by» (facts)
// is added to the airline line only for a codeshare: the airline that sells the flight (its logo) is not the one that flies it.
// Logos — Figma: BCDS – Token Studio – Beta, Airline logos Marketing (node 1433:35269).
const AIRLINE = {
  BA: ['British Airways', 'images/airline-mark-british-airways.svg'],
  UA: ['United Airlines', 'images/airline-mark-united.svg'],
  VS: ['Virgin Atlantic', 'images/airline-mark-virgin-atlantic.svg'],
  DL: ['Delta Air Lines', 'images/airline-mark-delta.svg'],
  AF: ['Air France', 'images/airline-mark-air-france.svg'],
  B6: ['JetBlue', 'images/airline-mark-jetblue.svg'],
  AA: ['American Airlines', 'images/airline-mark-american.svg'],
  EI: ['Aer Lingus', 'images/airline-mark-aer-lingus.svg'],
};
const AIRPORT = { JFK: 'JFK', EWR: 'Newark (EWR)', LGA: 'LaGuardia (LGA)', LHR: 'Heathrow (LHR)', LGW: 'Gatwick (LGW)', LCY: 'London City (LCY)' };
// Tab names. Under each name but All options — the lowest price in the tab (options-logic.md, «Табы»).
const TAB = { exact: 'As requested', dates: 'Alternate dates', airports: 'Nearby airports', all: 'All options' };

const fmt = (n) => `$${n.toLocaleString('en-US')}`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const minutes = (dur) => dur.match(/(\d+)h (\d+)m/).slice(1).reduce((h, m) => h * 60 + Number(m));
const day = ([y, m, d], shift) => new Date(Date.UTC(y, m, d + shift))
  .toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });

// Short names of the airports of a request, for «… instead of …» (options-logic.md, «Теги»).
const SHORT = { JFK: 'JFK', LHR: 'Heathrow', EWR: 'Newark', LGA: 'LaGuardia', LGW: 'Gatwick', LCY: 'London City' };
// Airports with US preclearance (CBP): the last stop before the US clears US immigration there.
// TODO: check the list against CBP (cbp.gov, Preclearance Locations) before it goes to the product.
const PRECLEARANCE = ['DUB', 'SNN', 'AUH', 'AUA', 'NAS', 'FPO', 'BDA',
  'YYC', 'YEG', 'YHZ', 'YUL', 'YOW', 'YYZ', 'YVR', 'YWG', 'YYJ'];
// Alliances of the airlines, for «Your preferred airline» (preferredAlliances in the request).
const ALLIANCE = { BA: 'oneworld', AA: 'oneworld', UA: 'Star Alliance', VS: 'SkyTeam', DL: 'SkyTeam', AF: 'SkyTeam' };

// Thresholds — [Открыто] in options-logic.md; these are the defaults.
const MIN_FOR_BEST = 3; // «best on the page» tags only with at least this many options
const FASTEST_LEAD = 30; // minutes: Fastest only this much faster than the next
const MAX_POSITIVE = 2; // positive tags on a card

// ---------- The logic (options-logic.md) ----------

const dateOf = ([y, m, d], shift = 0) => new Date(Date.UTC(y, m, d + shift));
const monthDay = (date) => date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const shiftText = (s) => `${plural(Math.abs(s), 'day')} ${s > 0 ? 'later' : 'earlier'}`;

// The stops of a flight: the layovers when the data has them, else the airports after «·» in «1 stop · DUB».
const stopsOf = (leg) => leg.layovers ? leg.layovers.map((l) => l.at)
  : leg.stops.includes('·') ? leg.stops.split('·')[1].split(',').map((s) => s.trim()) : [];
const tripTime = (o) => minutes(o.out.dur) + minutes(o.back.dur);
const nonstop = (o) => !stopsOf(o.out).length && !stopsOf(o.back).length;

// The dates against the request: the shift itself, not only the new date. Both flights by the same days — one tag with
// the range; otherwise «Departs …» / «Returns …», and the change of the trip's length as a tag of its own.
function dateTags(o) {
  const [s0, s1] = [o.out.shift || 0, o.back.shift || 0];
  const tags = [];
  if (s0 && s0 === s1) {
    const a = dateOf(REQUEST.out, s0), b = dateOf(REQUEST.back, s1);
    const range = a.getUTCMonth() === b.getUTCMonth() ? `${monthDay(a)}–${b.getUTCDate()}` : `${monthDay(a)} – ${monthDay(b)}`;
    return [`${range} · ${shiftText(s0)}`];
  }
  if (s0) tags.push(`Departs ${day(REQUEST.out, s0)} · ${shiftText(s0)}`);
  if (s1) tags.push(`Returns ${day(REQUEST.back, s1)} · ${shiftText(s1)}`);
  if (s1 !== s0) tags.push(`${plural(Math.abs(s1 - s0), 'night')} ${s1 > s0 ? 'longer' : 'shorter'}`);
  return tags;
}

// The airports against the request. One side of the trip: where it leaves and where it comes back (home), or where it
// arrives and where it leaves for home (away). An airport the traveler named (a city's airports) — the same templates
// without «instead of»; a single named airport, when used, needs no tag.
function airportTags(o) {
  const tags = [];
  const side = (named, first, second, firstText, secondText) => {
    const used = (a) => named.includes(a);
    const shown = (a) => !used(a) || named.length > 1; // a city of several airports: say which one
    if (first === second) {
      if (!shown(first)) return;
      tags.push(used(first) ? AIRPORT[first] : `${AIRPORT[first]} instead of ${named.map((a) => SHORT[a]).join(' / ')}`);
      return;
    }
    if (shown(first)) tags.push(`${firstText} ${AIRPORT[first]}`);
    if (shown(second)) tags.push(`${secondText} ${AIRPORT[second]}`);
  };
  side(REQUEST.from, o.out.from, o.back.to, 'Departs from', 'Returns to');
  side(REQUEST.to, o.out.to, o.back.from, 'Arrives at', 'Returns from');
  return tags;
}

// Warnings — risks of the trip; [Данные]: no tag without the fields (separateTickets, layovers).
function warningTags(o) {
  const layovers = [...(o.out.layovers || []), ...(o.back.layovers || [])];
  return [
    ...(o.separateTickets ? ['Separate tickets'] : []),
    ...(layovers.some((l) => l.changeTo) ? ['Airport change'] : []),
    ...(layovers.some((l) => l.overnight) ? ['Overnight layover'] : []),
    ...(REQUEST.maxLayover && layovers.some((l) => l.minutes > REQUEST.maxLayover) ? ['Long layover'] : []),
  ];
}

// What an option changes against the request: its groups (the tabs) and the information tags. Any date other than the
// requested one is Alternate dates; an airport the traveler named (a city's airports) is still «as requested».
function classify(o) {
  const home = (a) => REQUEST.from.includes(a);
  const away = (a) => REQUEST.to.includes(a);
  const offDates = Boolean(o.out.shift || o.back.shift);
  const offAirports = ![o.out.from, o.back.to].every(home) || ![o.out.to, o.back.from].every(away);
  const groups = [];
  if (!offDates && !offAirports) groups.push('exact');
  if (offDates) groups.push('dates');
  if (offAirports) groups.push('airports');
  return { groups, changes: [...dateTags(o), ...airportTags(o)], warnings: warningTags(o) };
}

// Properties of the option itself (1б); [Данные]: no tag without the field in the request or the option.
const preferred = (o) => {
  const codes = [o.out.code, o.back.code];
  const airlines = REQUEST.preferredAirlines || [], alliances = REQUEST.preferredAlliances || [];
  if (!airlines.length && !alliances.length) return undefined;
  return codes.every((c) => airlines.includes(c) || alliances.includes(ALLIANCE[c])); // [Открыто] operating carrier
};
const inBudget = (o) => (REQUEST.budget ? o.price <= REQUEST.budget : undefined);
const layoversFit = (o) => {
  if (!REQUEST.maxLayover) return undefined;
  return [...(o.out.layovers || []), ...(o.back.layovers || [])].every((l) => l.minutes <= REQUEST.maxLayover);
};
const preclearance = (o) => PRECLEARANCE.includes(stopsOf(o.back).at(-1));

// The positive tags over the whole page, not the tab: switching tabs does not move them. «Best on the page» (1а) —
// with at least MIN_FOR_BEST options; then the properties (1б). In the order of priority, at most MAX_POSITIVE a card.
function badgesOf(options) {
  const best = new Map(); // tag → the options that get it
  const give = (label, rows) => best.set(label, new Set(rows));
  const minBy = (rows, value) => rows.filter((o) => value(o) === Math.min(...rows.map(value)));
  const byRank = (a, b) => a.rank - b.rank;

  if (options.length >= MIN_FOR_BEST) {
    const exact = options.filter((o) => o.groups.includes('exact'));
    const stops = (o) => stopsOf(o.out).length + stopsOf(o.back).length;
    // Best match: as requested, the soft conditions met (when there are any), the fewest stops; then cheaper, then rank.
    const fits = exact.filter((o) => [preferred(o), inBudget(o), layoversFit(o)].every((ok) => ok !== false));
    const match = [...fits].sort((a, b) => stops(a) - stops(b) || a.price - b.price || byRank(a, b))[0];
    if (match) give('Best match', [match]);

    const lowest = minBy(options, (o) => o.price); // on a tie — all of them [Открыто]
    give('Lowest price', lowest);
    if (exact.length && !lowest.some((o) => exact.includes(o))) give('Lowest on your dates', minBy(exact, (o) => o.price));

    const times = options.map(tripTime).sort((a, b) => a - b);
    if (times.length > 1 && times[1] - times[0] >= FASTEST_LEAD) give('Fastest', options.filter((o) => tripTime(o) === times[0]));

    const direct = options.filter(nonstop);
    if (direct.length && direct.length < options.length) {
      const cheapest = minBy(direct, (o) => o.price);
      if (!cheapest.some((o) => lowest.includes(o))) give('Cheapest nonstop', cheapest);
    }
  }
  const someOverBudget = REQUEST.budget && options.some((o) => o.price > REQUEST.budget);

  return (o) => [
    ...['Best match', 'Lowest price', 'Lowest on your dates', 'Fastest', 'Cheapest nonstop']
      .filter((label) => best.get(label)?.has(o)).map((label) => ['tag--positive', label]),
    ...[
      [preferred(o), 'Your preferred airline'],
      [someOverBudget && inBudget(o), 'Within budget'],
      [o.freeChanges, 'Free changes'],
      [o.refundable, 'Refundable'],
      [o.suiteWithDoor, 'Suite with door'],
      [o.allAisleAccess, 'All-aisle access'],
      [preclearance(o), 'US preclearance'],
    ].filter(([ok]) => ok).map(([, label]) => ['tag--subtle', label]),
  ].slice(0, MAX_POSITIVE);
}

// The tabs: As requested first; then the group with the better deal (the cheaper option; on a tie, the next one);
// then the other group; All options last, by price. A group with no options has no tab; one tab alone is no tabs at all.
function tabsOf(options) {
  const byRank = (a, b) => a.rank - b.rank;
  const byPrice = (a, b) => a.price - b.price || a.rank - b.rank;
  const lists = {};
  for (const g of ['exact', 'dates', 'airports']) {
    const rows = options.filter((o) => o.groups.includes(g)).sort(g === 'exact' ? byRank : byPrice);
    if (rows.length) lists[g] = rows;
  }
  const better = (a, b) => {
    const pa = lists[a].map((o) => o.price), pb = lists[b].map((o) => o.price);
    for (let i = 0; i < Math.min(pa.length, pb.length); i++) if (pa[i] !== pb[i]) return pa[i] - pb[i];
    return pb.length - pa.length;
  };
  const tabs = [...(lists.exact ? ['exact'] : []), ...['dates', 'airports'].filter((g) => lists[g]).sort(better)];
  if (tabs.length > 1) {
    tabs.push('all');
    lists.all = options; // sorted by the sort button (SORT)
  }
  return tabs.map((g) => ({ g, rows: lists[g] }));
}

// ---------- The page ----------

function logoHtml(code) {
  const [name, src] = AIRLINE[code];
  return `<span class="offer__logo"><img src="${src}" alt="${esc(name)}"></span>`;
}

// A flight: airline, departure, duration and stops, arrival.
function legHtml(label, l) {
  return `<div class="offer__leg" role="group" aria-label="${label}">
    ${logoHtml(l.code)}
    <p class="offer__point"><span class="offer__time">${esc(l.dep)}</span><span class="offer__airport">${esc(l.from)}</span></p>
    <p class="offer__path${l.stop ? ' offer__path--stop' : ''}"><span>${esc(l.dur)}</span><span class="offer__line" aria-hidden="true"></span><span>${esc(l.stops)}</span></p>
    <p class="offer__point offer__point--end"><span class="offer__time">${esc(l.arr)}${l.plus ? `<span class="offer__plus" aria-label=", next day">+${l.plus}</span>` : ''}</span><span class="offer__airport">${esc(l.to)}</span></p>
  </div>`;
}

const airlinesOf = (o) => [...new Set([o.out.code, o.back.code])].map((c) => AIRLINE[c][0]).join(' and ');

function cardHtml(o, badges) {
  const tags = [
    ...badges(o).map(([type, label]) => `<li class="tag tag--sm ${type}">${esc(label)}</li>`),
    // TODO: the information tags are a neutral outline tag and the warnings a caution tag with a warning icon; the
    // collection has neither (nor icons in tags: a calendar for dates, a pin for airports) — tag--subtle and
    // tag--critical until the owner decides. The default dark tag is not used.
    ...o.changes.map((c) => `<li class="tag tag--sm tag--subtle">${esc(c)}</li>`),
    ...o.warnings.map((w) => `<li class="tag tag--sm tag--critical">${esc(w)}</li>`),
  ];
  const name = `${airlinesOf(o)}, ${fmt(o.price)} per traveler`;
  return `<li><article class="offer" aria-label="${esc(name)}">
    <div class="offer__main">
      ${tags.length ? `<ul class="offer__tags" aria-label="About this option">${tags.join('')}</ul>` : ''}
      ${legHtml('Out', o.out)}
      ${legHtml('Back', o.back)}
      <p class="offer__airlines"><span class="offer__airline">${esc(airlinesOf(o))}</span>${o.facts ? `, ${esc(o.facts)}` : ''}</p>
      <div class="offer__why">
        <button class="button button--text-brand" type="button" aria-expanded="false" aria-controls="offer-${o.id}-why"><span class="button__label">Why this option</span><span class="button__icon icon icon--expand-more" aria-hidden="true"></span></button>
        <div class="offer__note" id="offer-${o.id}-why" hidden><p>${esc(o.note)}</p></div>
      </div>
    </div>
    <div class="offer__aside">
      <p class="offer__price"><span class="offer__amount">${fmt(o.price)}</span><span class="offer__per">per traveler<br>${fmt(o.price * REQUEST.pax)} total for ${REQUEST.pax} adults<br>taxes &amp; fees included</span></p>
      <a class="button button--sm offer__book" href="#" aria-label="Review & Book: ${esc(name)}"><span class="button__label">Review &amp; Book</span><span class="button__icon icon icon--chevron-right" aria-hidden="true"></span></a>
    </div>
  </article></li>`;
}

const variant = VARIANTS[new URLSearchParams(location.search).get('variant')] ? new URLSearchParams(location.search).get('variant') : 'max';
const options = OPTIONS.filter((o) => VARIANTS[variant].includes(o.id)).map((o) => ({ ...o, ...classify(o) }));
const badges = badgesOf(options);
const tabs = tabsOf(options);

// Sorting of All options (options-logic.md, «Сортировка»). Recommended — the expert's first option (lowest rank) first, then by price; Price — by price;
// Duration — by the time of both flights. A tie goes by price, then by the expert's order.
const pick = Math.min(...options.map((o) => o.rank));
const byPrice = (a, b) => a.price - b.price || a.rank - b.rank;
const SORT = {
  recommended: (a, b) => (b.rank === pick) - (a.rank === pick) || byPrice(a, b),
  price: byPrice,
  duration: (a, b) => tripTime(a) - tripTime(b) || byPrice(a, b),
};

// The heading counts the options of the page: «6 flight options for your trip».
document.getElementById('options-title').textContent = `${options.length} flight option${options.length === 1 ? '' : 's'} for your trip`;

const list = document.getElementById('options-list');
const panel = document.getElementById('options-panel');
const sort = document.querySelector('.options__sort');
const sortButton = sort.querySelector('.dropdown');
let current = tabs[0].g;
const render = (g) => {
  current = g;
  sort.hidden = g !== 'all';
  const rows = tabs.find((t) => t.g === g).rows;
  list.innerHTML = (g === 'all' ? [...rows].sort(SORT[sortButton.dataset.value]) : rows).map((o) => cardHtml(o, badges)).join('');
};

if (tabs.length > 1) {
  document.querySelector('.options__filters').innerHTML = tabs.map(({ g, rows }, i) => `<button class="tabs__tab" type="button" role="tab" id="filter-${g}" aria-selected="${i === 0}" aria-controls="options-panel"${i ? ' tabindex="-1"' : ''} data-filter="${g}"><span>${TAB[g]}</span>${g === 'all' ? '' : ` <span class="options__tab-price">from ${fmt(Math.min(...rows.map((o) => o.price)))}</span>`}</button>`).join('');
  panel.setAttribute('role', 'tabpanel');
  panel.setAttribute('aria-labelledby', `filter-${tabs[0].g}`);
} else {
  document.querySelector('.results__tools').hidden = true;
}
render(tabs[0].g);

// All the tabs control one panel: tabs.js hides the panels of the tabs not chosen, so the panel is shown again here.
document.addEventListener('tabs-change', (event) => {
  const { tab } = event.detail;
  if (!tab.closest('.options__filters')) return;
  panel.hidden = false;
  panel.setAttribute('aria-labelledby', tab.id);
  render(tab.dataset.filter);
});

// A sort chosen: dropdown.js writes the option into the button; here — «Sort: » before it, and the list again.
document.addEventListener('menu-change', (event) => {
  const { opener, option } = event.detail;
  if (opener !== sortButton) return;
  opener.querySelector('.dropdown__label').textContent = `Sort: ${option.querySelector('.menu__label').textContent}`;
  render(current);
});

// The site menu links to the variants of the page; the current one is marked.
for (const link of document.querySelectorAll('#site-nav [data-variant]')) {
  if (link.dataset.variant === variant) link.setAttribute('aria-current', 'page');
}

// «Why this option» — a disclosure: the note opens under the button, inside the card (Figma: Variant2).
document.addEventListener('click', (event) => {
  const button = event.target.closest('.offer__why > .button');
  if (!button) return;
  const open = button.getAttribute('aria-expanded') !== 'true';
  button.setAttribute('aria-expanded', open);
  document.getElementById(button.getAttribute('aria-controls')).hidden = !open;
  const icon = button.querySelector('.icon');
  icon.classList.toggle('icon--expand-less', open);
  icon.classList.toggle('icon--expand-more', !open);
});
