// Options page — an experiment outside the design system (see options.html). The list logic is described in
// options-logic.md: the groups, tags and tabs are worked out here from the request and the options, not written by hand.
// Three variants of the page (?variant=min | mid | max, links in the site menu) show 3, 6 or 10 of the same options.
// «Why this option» opens the note inside the card (Figma: Untitled, FlightSegment, node 12:1692; open — 14:2058).
// tabs.js sends tabs-change; menu.js and dropdown.js run the sort menu and the site menu.
import { AIRLINE, OPTIONS, REQUEST, VARIANTS, badgesOf, classify, day, esc, fmt, tripTime } from './options-data.js';

// Tab names. Under each name but All options — the lowest price in the tab (options-logic.md, «Табы»).
const TAB = { exact: 'As requested', dates: 'Flexible dates', airports: 'Nearby airports', all: 'All options' };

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
