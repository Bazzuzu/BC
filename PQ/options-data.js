// Options pages — the shared part: the request, the options, the airlines and the tag logic (options-logic.md).
// Used by options.js (variant 1) and options-2.js (variant 2); the page code stays in each page's own file.
// Data fields only variant 2 shows: airlinePrice (the airline's own price per traveler), layover (on a leg with a stop),
// amenities (a few options). All values are examples.


// The traveler's request. from / to — the airports they named (a whole city, "New York, all airports", would list all
// of them). Date Flexibility does not change the groups: any other date is Flexible dates (options-logic.md).
export const REQUEST = { from: ['JFK'], to: ['LHR'], out: [2027, 0, 14], back: [2027, 0, 21], pax: 2 };

// The options the expert found, in the expert's order (rank). A flight's shift — days from the requested date.
// All flights, prices and notes are example values.
export const OPTIONS = [
  { id: 1, rank: 1, price: 3540, airlinePrice: 4620, amenities: ['lie-flat', 'suite', 'wifi', 'aisle', 'lounge'],
    out: { code: 'BA', dep: '6:25 PM', from: 'JFK', arr: '6:35 AM', plus: 1, to: 'LHR', dur: '7h 10m', stops: 'Nonstop', no: 'BA 112', plane: 'Airbus A350-1000', cabin: 'Club Suite', term: '8' },
    back: { code: 'BA', dep: '11:15 AM', from: 'LHR', arr: '2:10 PM', to: 'JFK', dur: '7h 55m', stops: 'Nonstop', no: 'BA 117', plane: 'Airbus A350-1000', cabin: 'Club Suite', term: '5' },
    note: 'The lowest-priced nonstop on a single ticket from JFK on your exact dates. A suite with a door overnight to London, and a daytime flight home, so no second night on a plane.' },
  { id: 2, rank: 2, price: 3890, airlinePrice: 4980, amenities: ['lie-flat', 'suite', 'wifi', 'aisle', 'lounge'], facts: 'Operated by Delta Air Lines',
    out: { code: 'VS', dep: '10:00 PM', from: 'JFK', arr: '9:40 AM', plus: 1, to: 'LHR', dur: '6h 40m', stops: 'Nonstop', no: 'VS 4', plane: 'Airbus A330-900neo', cabin: 'Delta One', term: '4', op: 'Delta Air Lines' },
    back: { code: 'VS', dep: '4:00 PM', from: 'LHR', arr: '7:00 PM', to: 'JFK', dur: '8h 00m', stops: 'Nonstop', no: 'VS 3', plane: 'Airbus A330-900neo', cabin: 'Delta One', term: '3', op: 'Delta Air Lines' },
    note: 'The quickest trip: 14h 40m in the air for both flights. The late departure leaves you a full working day before you fly.' },
  { id: 3, rank: 3, price: 3290, airlinePrice: 4290,
    out: { code: 'AF', dep: '5:30 PM', from: 'JFK', arr: '8:50 AM', plus: 1, to: 'LHR', dur: '10h 20m', stops: '1 stop · CDG', stop: true, layover: '1h 45m', segments: [
      { no: 'AF 7', plane: 'Boeing 777-300ER', cabin: 'Business', term: '1', dep: '5:30 PM', from: 'JFK', arr: '6:55 AM', arrDay: 1, to: 'CDG', dur: '7h 25m' },
      { no: 'AF 1580', plane: 'Airbus A320', cabin: 'Business (Europe)', term: '2F', day: 1, dep: '8:40 AM', from: 'CDG', arr: '8:50 AM', arrDay: 1, to: 'LHR', dur: '1h 10m' }] },
    back: { code: 'AF', dep: '10:00 AM', from: 'LHR', arr: '3:55 PM', to: 'JFK', dur: '10h 55m', stops: '1 stop · CDG', stop: true, layover: '2h 10m', segments: [
      { no: 'AF 1381', plane: 'Airbus A220-300', cabin: 'Business (Europe)', term: '4', dep: '10:00 AM', from: 'LHR', arr: '12:15 PM', to: 'CDG', dur: '1h 15m' },
      { no: 'AF 22', plane: 'Boeing 777-300ER', cabin: 'Business', term: '2E', dep: '2:25 PM', from: 'CDG', arr: '3:55 PM', to: 'JFK', dur: '7h 30m' }] },
    note: 'One stop in Paris each way on your exact dates, for $250 less per traveler than our pick.' },
  { id: 4, rank: 4, price: 3260, airlinePrice: 4480,
    out: { code: 'EI', dep: '5:00 PM', from: 'JFK', arr: '8:05 AM', plus: 1, to: 'LHR', dur: '10h 05m', stops: '1 stop · DUB', stop: true, layover: '2h 20m', segments: [
      { no: 'EI 104', plane: 'Airbus A330-300', cabin: 'Business class', term: '6', dep: '5:00 PM', from: 'JFK', arr: '4:15 AM', arrDay: 1, to: 'DUB', dur: '6h 15m' },
      { no: 'EI 152', plane: 'Airbus A320neo', cabin: 'AerSpace', term: '2', day: 1, dep: '6:35 AM', from: 'DUB', arr: '8:05 AM', arrDay: 1, to: 'LHR', dur: '1h 30m' }] },
    back: { code: 'EI', dep: '7:50 AM', from: 'LHR', arr: '1:55 PM', to: 'JFK', dur: '11h 05m', stops: '1 stop · DUB', stop: true, layover: '2h 05m', segments: [
      { no: 'EI 151', plane: 'Airbus A320neo', cabin: 'AerSpace', term: '2', dep: '7:50 AM', from: 'LHR', arr: '9:10 AM', to: 'DUB', dur: '1h 20m' },
      { no: 'EI 105', plane: 'Airbus A330-300', cabin: 'Business class', term: '2', dep: '11:15 AM', from: 'DUB', arr: '1:55 PM', to: 'JFK', dur: '7h 40m' }] },
    note: 'One short stop in Dublin each way. On the way home you clear US immigration in Dublin and land at JFK as a domestic arrival.' },
  { id: 5, rank: 5, price: 3300, airlinePrice: 4310, facts: 'Back operated by British Airways',
    out: { code: 'AA', shift: -1, dep: '6:00 PM', from: 'JFK', arr: '6:00 AM', plus: 1, to: 'LHR', dur: '7h 00m', stops: 'Nonstop', no: 'AA 100', plane: 'Boeing 777-200', cabin: 'Flagship Business', term: '8' },
    back: { code: 'AA', dep: '9:55 AM', from: 'LHR', arr: '12:55 PM', to: 'JFK', dur: '8h 00m', stops: 'Nonstop', no: 'AA 6143', plane: 'Boeing 777-300ER', cabin: 'Club Suite', term: '5', op: 'British Airways' },
    note: 'Out a day earlier and home on your date. Nonstop both ways, for $240 less per traveler than our pick.' },
  { id: 6, rank: 6, price: 3180, airlinePrice: 4150, amenities: ['lie-flat', 'wifi', 'aisle', 'lounge'],
    out: { code: 'UA', dep: '9:00 PM', from: 'EWR', arr: '9:05 AM', plus: 1, to: 'LHR', dur: '7h 05m', stops: 'Nonstop', no: 'UA 16', plane: 'Boeing 767-400ER', cabin: 'Polaris', term: 'C' },
    back: { code: 'UA', dep: '12:25 PM', from: 'LHR', arr: '3:35 PM', to: 'EWR', dur: '8h 10m', stops: 'Nonstop', no: 'UA 17', plane: 'Boeing 767-400ER', cabin: 'Polaris', term: '2' },
    note: 'If you can fly from Newark: nonstop both ways on your dates, for $360 less per traveler than our pick. Every seat has direct aisle access.' },
  { id: 7, rank: 7, price: 3020, airlinePrice: 3980,
    out: { code: 'VS', shift: 2, dep: '7:30 PM', from: 'JFK', arr: '7:25 AM', plus: 1, to: 'LHR', dur: '6h 55m', stops: 'Nonstop', no: 'VS 26', plane: 'Airbus A330-900neo', cabin: 'Upper Class', term: '4' },
    back: { code: 'VS', shift: 2, dep: '11:40 AM', from: 'LHR', arr: '2:40 PM', to: 'JFK', dur: '8h 00m', stops: 'Nonstop', no: 'VS 9', plane: 'Airbus A330-900neo', cabin: 'Upper Class', term: '3' },
    note: 'Two days later both ways, nonstop, for $520 less per traveler than our pick.' },
  { id: 8, rank: 8, price: 2890, airlinePrice: 3640, amenities: ['lie-flat', 'suite', 'wifi', 'aisle'],
    out: { code: 'B6', dep: '7:00 PM', from: 'JFK', arr: '7:05 AM', plus: 1, to: 'LGW', dur: '7h 05m', stops: 'Nonstop', no: 'B6 1620', plane: 'Airbus A321LR', cabin: 'Mint', term: '5' },
    back: { code: 'B6', dep: '11:45 AM', from: 'LGW', arr: '2:55 PM', to: 'JFK', dur: '8h 10m', stops: 'Nonstop', no: 'B6 1621', plane: 'Airbus A321LR', cabin: 'Mint', term: 'S' },
    note: 'A Mint suite with a closing door, into Gatwick, for $650 less per traveler than our pick. Trains reach London Victoria in about 30 minutes.' },
  { id: 9, rank: 9, price: 3100, airlinePrice: 4060, facts: 'Out operated by Virgin Atlantic',
    out: { code: 'DL', shift: -2, dep: '9:30 PM', from: 'JFK', arr: '9:35 AM', plus: 1, to: 'LHR', dur: '7h 05m', stops: 'Nonstop', no: 'DL 4400', plane: 'Airbus A350-1000', cabin: 'Upper Class', term: '4', op: 'Virgin Atlantic' },
    back: { code: 'DL', shift: -2, dep: '10:40 AM', from: 'LHR', arr: '1:40 PM', to: 'JFK', dur: '8h 00m', stops: 'Nonstop', no: 'DL 3', plane: 'Airbus A330-900neo', cabin: 'Delta One', term: '3' },
    note: 'Two days earlier both ways, nonstop, for $440 less per traveler than our pick.' },
  { id: 10, rank: 10, price: 2760, airlinePrice: 3720,
    out: { code: 'UA', shift: 2, dep: '6:10 PM', from: 'EWR', arr: '6:20 AM', plus: 1, to: 'LHR', dur: '7h 10m', stops: 'Nonstop', no: 'UA 110', plane: 'Boeing 787-10', cabin: 'Polaris', term: 'C' },
    back: { code: 'UA', shift: 2, dep: '8:45 AM', from: 'LHR', arr: '11:55 AM', to: 'EWR', dur: '8h 10m', stops: 'Nonstop', no: 'UA 111', plane: 'Boeing 787-10', cabin: 'Polaris', term: '2' },
    note: 'The lowest price we found: from Newark, two days later both ways, for $780 less per traveler than our pick.' },
];

// The variants of the page: which options each one shows (the menu links to them).
export const VARIANTS = { min: [1, 2, 4], mid: [1, 4, 5, 6, 7, 9], max: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] };

// Airlines by code: the name (the logo's alt text and the airline line of the card) and the logo. «Operated by» (facts)
// is added to the airline line only for a codeshare: the airline that sells the flight (its logo) is not the one that flies it.
// Logos — Figma: BCDS – Token Studio – Beta, Airline logos Marketing (node 1433:35269).
export const AIRLINE = {
  BA: ['British Airways', 'images/airline-mark-british-airways.svg'],
  UA: ['United Airlines', 'images/airline-mark-united.svg'],
  VS: ['Virgin Atlantic', 'images/airline-mark-virgin-atlantic.svg'],
  DL: ['Delta Air Lines', 'images/airline-mark-delta.svg'],
  AF: ['Air France', 'images/airline-mark-air-france.svg'],
  B6: ['JetBlue', 'images/airline-mark-jetblue.svg'],
  AA: ['American Airlines', 'images/airline-mark-american.svg'],
  EI: ['Aer Lingus', 'images/airline-mark-aer-lingus.svg'],
};
export const AIRPORT = { JFK: 'JFK', EWR: 'Newark (EWR)', LGA: 'LaGuardia (LGA)', LHR: 'Heathrow (LHR)', LGW: 'Gatwick (LGW)', LCY: 'London City (LCY)' };

// The open card of variant 2 (Figma: node 116:13245) — the flights of a trip. A nonstop leg carries its flight in the leg
// (no — the flight number, plane, cabin, term — the departure terminal, op — the airline that flies it, for a codeshare);
// a leg with stops lists its flights in segments (day / arrDay — days after the leg's departure date).
// Cities and airport names, for the flights.
export const PLACE = {
  JFK: ['New York', 'John F. Kennedy International Airport'], EWR: ['New York', 'Newark Liberty International Airport'],
  LHR: ['London', 'London Heathrow Airport'], LGW: ['London', 'London Gatwick Airport'],
  DUB: ['Dublin', 'Dublin Airport'], CDG: ['Paris', 'Paris Charles de Gaulle Airport'],
};
// What a cabin has on board (Figma: Amenities). Example values.
export const CABIN = {
  'Club Suite': ['lie-flat', 'suite', 'wifi', 'aisle', 'lounge'],
  'Upper Class': ['lie-flat', 'wifi', 'aisle', 'bar', 'lounge'],
  'Delta One': ['lie-flat', 'suite', 'wifi', 'aisle', 'lounge'],
  'Flagship Business': ['lie-flat', 'wifi', 'aisle', 'lounge'],
  Polaris: ['lie-flat', 'wifi', 'aisle', 'lounge'],
  Mint: ['lie-flat', 'suite', 'wifi', 'aisle'],
  Business: ['lie-flat', 'wifi', 'aisle', 'lounge'],
  'Business class': ['lie-flat', 'suite', 'wifi', 'aisle', 'bar', 'lounge'],
  AerSpace: ['standard-seat', 'middle-free', 'lounge', 'snack', 'wifi'],
  'Business (Europe)': ['standard-seat', 'middle-free', 'lounge', 'snack', 'wifi'],
};

export const fmt = (n) => `$${n.toLocaleString('en-US')}`;
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const minutes = (dur) => dur.match(/(\d+)h (\d+)m/).slice(1).reduce((h, m) => h * 60 + Number(m));
export const day = ([y, m, d], shift) => new Date(Date.UTC(y, m, d + shift))
  .toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });

// Short names of the airports of a request, for «… instead of …» (options-logic.md, «Теги»).
const SHORT = { JFK: 'JFK', LHR: 'Heathrow', EWR: 'Newark', LGA: 'LaGuardia', LGW: 'Gatwick', LCY: 'London City' };
// Airports with US preclearance (CBP): the last stop before the US clears US immigration there.
// TODO: check the list against CBP (cbp.gov, Preclearance Locations) before it goes to the product.
export const PRECLEARANCE = ['DUB', 'SNN', 'AUH', 'AUA', 'NAS', 'FPO', 'BDA',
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
export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const shiftText = (s) => `${plural(Math.abs(s), 'day')} ${s > 0 ? 'later' : 'earlier'}`;

// The stops of a flight: the layovers when the data has them, else the airports after «·» in «1 stop · DUB».
export const stopsOf = (leg) => leg.layovers ? leg.layovers.map((l) => l.at)
  : leg.stops.includes('·') ? leg.stops.split('·')[1].split(',').map((s) => s.trim()) : [];
export const tripTime = (o) => minutes(o.out.dur) + minutes(o.back.dur);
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
// requested one is Flexible dates; an airport the traveler named (a city's airports) is still «as requested».
export function classify(o) {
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
export function badgesOf(options) {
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
