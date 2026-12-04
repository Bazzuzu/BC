// Route (#101): the swap button exchanges departure and destination. A field shows "prefix value" (stacked) or the
// value, or the placeholder when empty; the swap button hides by CSS while both are empty. setPlace() is shared with
// the airport search (airport.js), which opens from the fields. Pages are inserted into index.html, so events are
// delegated.

export function setPlace(field, value) {
  const out = field.querySelector('.input__value');
  field.dataset.value = value;
  out.classList.toggle('is-placeholder', !value);
  out.textContent = value || field.dataset.placeholder;
  if (value && field.dataset.prefix) {
    const prefix = document.createElement('span');
    prefix.className = 'route__prefix';
    prefix.textContent = `${field.dataset.prefix} `; // the space keeps the name "From: New York"
    out.prepend(prefix);
  }
}

document.addEventListener('click', (event) => {
  const swap = event.target.closest('.route__swap');
  if (!swap) return;
  const [from, to] = swap.closest('.route').querySelectorAll('.route__field');
  const departure = from.dataset.value;
  setPlace(from, to.dataset.value);
  setPlace(to, departure);
});

// Shimmer (#248): every motion.duration.shimmer-interval a light gradient runs once over the empty destination of a
// search form (route.css) — only where it is shown, not under the pointer or the focus, not in a hidden tab and not
// with reduced motion. The attribute goes when the pass ends (or is cut: a city is chosen).
const SHIMMER = '.search-form > .route .route__field[data-kind="to"]';
const tokenMs = (name) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
const calm = matchMedia('(prefers-reduced-motion: reduce)');

function shimmer() {
  if (document.hidden || calm.matches) return;
  for (const field of document.querySelectorAll(SHIMMER)) {
    const value = field.querySelector('.input__value.is-placeholder');
    if (!value?.checkVisibility() || field.matches(':hover, :focus')) continue;
    value.setAttribute('data-shimmer', '');
  }
}
const stop = (event) => {
  if (event.animationName === 'route-shimmer') event.target.removeAttribute('data-shimmer');
};
document.addEventListener('animationend', stop);
document.addEventListener('animationcancel', stop);
const interval = tokenMs('--motion-duration-shimmer-interval');
if (interval > 0) setInterval(shimmer, interval);
