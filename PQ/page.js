// Behavior of every sandbox page — the sandbox (index.html) and the standalone pages, e.g. home-page.html (#154).
// The breakpoint from the tokens size.breakpoint.* (custom properties do not work in @media): data-breakpoint on <html>,
// also written into .sandbox-breakpoint when the page has one. aria-disabled buttons stay focusable, so the page blocks
// their click; sandbox forms do not submit.

const root = document.documentElement;
const style = getComputedStyle(root);
// Inside tablet, the layout step (#200): data-tablet="sm | md | lg" from size.breakpoint.tablet-*; token values do not change
// between the steps, only layouts that need them read the attribute (the Home hero).
const query = (name) => [name, matchMedia(`(min-width: ${style.getPropertyValue(`--size-breakpoint-${name}`).trim()})`)];
const queries = ['mobile', 'tablet', 'desktop'].map(query);
const steps = ['tablet-sm', 'tablet-md', 'tablet-lg'].map(query);
function setBreakpoint() {
  const name = queries.filter(([, q]) => q.matches).pop()[0];
  root.dataset.breakpoint = name;
  if (name === 'tablet') root.dataset.tablet = steps.filter(([, q]) => q.matches).pop()[0].slice('tablet-'.length);
  else delete root.dataset.tablet;
  const label = document.querySelector('.sandbox-breakpoint');
  if (label) label.textContent = name === 'tablet' ? `tablet-${root.dataset.tablet}` : name;
}
[...queries, ...steps].forEach(([, q]) => q.addEventListener('change', setBreakpoint));
setBreakpoint();

document.addEventListener('click', (event) => {
  if (event.target.closest('[aria-disabled="true"]')) event.preventDefault();
}, true);
document.addEventListener('submit', (event) => event.preventDefault());
