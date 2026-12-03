// Route list on mobile (#240): the routes of all columns flow into columns of up to twelve (route-list.css), the
// columns are swiped. A row's line is its top border: the first route of every mobile column has none. CSS cannot
// count routes across the lists of the desktop columns, so this script marks them (data-column-start). Pages are
// inserted into index.html — lists are marked when they appear.

const ROWS = 12; // the rows of the mobile grid, route-list.css

function mark(list) {
  [...list.querySelectorAll('.route-list__column > li')]
    .forEach((route, i) => route.toggleAttribute('data-column-start', i % ROWS === 0));
}

const markAll = () => document.querySelectorAll('.route-list').forEach(mark);
new MutationObserver(markAll).observe(document.body, { childList: true, subtree: true });
markAll();
