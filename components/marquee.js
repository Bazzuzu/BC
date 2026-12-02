// Marquee (#145): a row that does not fit runs as a loop. The row is measured as one line of its items with the
// smallest gap; wider than the box — the list is copied once (aria-hidden, so it is read once) and data-marquee="run"
// starts the track; the duration is motion.duration.marquee × the number of items, so the speed stays the same.
// With reduced motion it does not run: data-marquee="wrap", the items wrap. It fits again — the copy goes. Pages are
// inserted into index.html, so the rows are set up when they appear; a row is measured again when its box changes
// size or an image in it loads.

const reduced = matchMedia('(prefers-reduced-motion: reduce)');

function update(box) {
  const list = box.querySelector('.marquee__list:not([aria-hidden])');
  if (!list) return;
  const items = [...list.children];
  const gap = parseFloat(getComputedStyle(list).columnGap) || 0;
  const line = items.reduce((sum, item) => sum + item.offsetWidth, 0) + gap * (items.length - 1);
  const fits = line <= box.clientWidth;
  const state = fits ? '' : reduced.matches ? 'wrap' : 'run';
  const copy = box.querySelector('.marquee__list[aria-hidden]');
  if (state === 'run' && !copy) {
    const clone = list.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    clone.removeAttribute('aria-label');
    list.after(clone);
  }
  if (state !== 'run' && copy) copy.remove();
  const step = parseFloat(getComputedStyle(box).getPropertyValue('--motion-duration-marquee'));
  if (step) box.style.setProperty('--marquee-duration', `${step * items.length}ms`);
  if (box.dataset.marquee !== state) box.dataset.marquee = state;
}

const sized = new ResizeObserver((entries) => entries.forEach((entry) => update(entry.target)));
const seen = new WeakSet();
function setUp() {
  document.querySelectorAll('[data-marquee]').forEach((box) => {
    if (seen.has(box)) return;
    seen.add(box);
    sized.observe(box);
    update(box);
  });
}

new MutationObserver(setUp).observe(document.body, { childList: true, subtree: true });
document.addEventListener('load', (event) => {
  const box = event.target.closest?.('[data-marquee]');
  if (box) update(box);
}, true);
reduced.addEventListener('change', () => document.querySelectorAll('[data-marquee]').forEach(update));
setUp();
