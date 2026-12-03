// Route list (#240, #242): as many columns as fit, so that most routes keep to one line — three, two or one
// (route-list.css, data-columns on the list). A route's width on one line is measured (the link at max-content, the
// text not wrapped); the column must hold the typical one — the width three quarters of the routes do not exceed
// (SHARE): longer, untypical routes may wrap to two lines. A list in a hidden tab panel has no width: it is measured
// when its tab shows it (tabs-change). Not on scroll: measuring lays the routes out again.
// One column: the routes of all lists flow down, up to twelve in a column, the columns are swiped. A row's line is its
// top border: the first route of every column has none. CSS cannot count routes across the lists, so this script
// marks them (data-column-start). Pages are inserted into index.html — lists are set up when they appear.

const ROWS = 12; // the rows of one column, route-list.css
const SHARE = 0.75; // most routes keep to one line

function mark(list) {
  [...list.querySelectorAll('.route-list__column > li')]
    .forEach((route, i) => route.toggleAttribute('data-column-start', i % ROWS === 0));
}

function fit(list) {
  const width = list.parentElement.clientWidth;
  if (!width) return;
  const gap = parseFloat(getComputedStyle(list).columnGap);
  const routes = [...list.querySelectorAll('.route-list__link')].map((link) => {
    const text = link.querySelector('.route-list__text');
    link.style.width = 'max-content';
    text.style.whiteSpace = 'nowrap';
    const one = link.offsetWidth;
    link.style.width = '';
    text.style.whiteSpace = '';
    return one;
  }).sort((a, b) => a - b);
  if (!routes.length) return;
  const typical = routes[Math.ceil(routes.length * SHARE) - 1];
  list.dataset.columns = Math.min(3, Math.max(1, Math.floor((width + gap) / (typical + gap))));
}

const setUp = (root) => root.querySelectorAll('.route-list').forEach((list) => { mark(list); fit(list); });
new MutationObserver(() => setUp(document)).observe(document.body, { childList: true, subtree: true });
addEventListener('resize', () => setUp(document));
document.addEventListener('tabs-change', (event) => { if (event.detail.panel) setUp(event.detail.panel); });
setUp(document);
