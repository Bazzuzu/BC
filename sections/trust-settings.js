// Trust v2 row settings (#267) — a presentation tool of the section «Trusted by Thousands Travelers» (.trust--v2), not
// a part of the site: on hover (or keyboard focus) a settings button shows in the top right corner of the section; it
// opens a panel with the rows of the section — the Trustpilot reviews, As Featured In, the video reviews, the
// accreditations; a row moves by dragging or with its up and down buttons and hides with its checkbox, the section
// follows at once. The heading and the rating stay first. Hidden rows — hidden (the grid of the section skips them).
// The layout lives in the address: ?trust=videos,reviews,~featured,badges (the order, ~ — hidden); Reset goes back to
// the section as built. The script builds the button and the panel (trust.css); events are delegated — pages are
// inserted into index.html.

const ROWS = [
  ['reviews', '.trust__carousel', 'Trustpilot reviews'],
  ['featured', '.trust__featured', 'As Featured In'],
  ['videos', '.trust__videos', 'Video reviews'],
  ['badges', '.trust__badges', 'Accreditations'],
];
const state = new WeakMap(); // section → { rows: Map(key → element), initial, order, hidden }

function setUp(section) {
  if (state.has(section)) return;
  const inner = section.querySelector('.trust__inner');
  const rows = new Map(ROWS.map(([key, selector]) => [key, inner?.querySelector(`:scope > ${selector}`)]).filter(([, el]) => el));
  if (!inner || rows.size < 2) return;
  const initial = [...rows.keys()].sort((a, b) => (rows.get(a).compareDocumentPosition(rows.get(b)) & 2 ? 1 : -1));
  const s = { inner, rows, initial, order: [...initial], hidden: new Set() };
  state.set(section, s);

  const saved = new URLSearchParams(location.search).get('trust');
  if (saved) {
    const listed = saved.split(',').map((item) => item.replace(/^~/, '')).filter((key) => rows.has(key));
    saved.split(',').filter((item) => item.startsWith('~')).forEach((item) => rows.has(item.slice(1)) && s.hidden.add(item.slice(1)));
    s.order = [...new Set([...listed, ...initial])];
  }

  const id = `${section.getAttribute('aria-labelledby') ?? 'trust'}-settings`;
  const box = document.createElement('div');
  box.className = 'trust-settings';
  box.innerHTML = `
    <button class="button button--sm button--inverse trust-settings__toggle" type="button" aria-label="Section settings" aria-expanded="false" aria-controls="${id}"><span class="button__icon icon icon--settings" aria-hidden="true"></span></button>
    <div class="trust-settings__panel" id="${id}" role="group" aria-labelledby="${id}-title" hidden>
      <div class="trust-settings__head">
        <h3 class="trust-settings__title" id="${id}-title">Section rows</h3>
        <button class="button button--sm button--ghost" type="button" aria-label="Close section settings" data-trust-close><span class="button__icon icon icon--close" aria-hidden="true"></span></button>
      </div>
      <p class="trust-settings__note" id="${id}-note">Drag a row or use the arrows to move it; the checkbox shows or hides it.</p>
      <ol class="trust-settings__list" aria-describedby="${id}-note"></ol>
      <div class="trust-settings__foot">
        <button class="button button--text-brand" type="button" data-trust-reset><span class="button__label">Reset</span></button>
      </div>
      <p class="trust-settings__status" aria-live="polite"></p>
    </div>`;
  section.append(box);
  apply(section, { write: false });
  render(section);
}

const nameOf = (key) => ROWS.find(([k]) => k === key)[2];
const boxOf = (target) => target.closest?.('.trust-settings');
const sectionOf = (target) => target.closest?.('.trust--v2');

function apply(section, { write = true } = {}) {
  const s = state.get(section);
  let ref = s.inner.querySelector(':scope > .trust__head');
  for (const key of s.order) {
    const el = s.rows.get(key);
    if (ref ? ref.nextElementSibling !== el : s.inner.firstElementChild !== el) {
      if (ref) ref.after(el); else s.inner.prepend(el);
    }
    el.hidden = s.hidden.has(key);
    ref = el;
  }
  if (!write) return;
  const url = new URL(location.href);
  if (s.hidden.size || s.order.some((key, i) => key !== s.initial[i])) {
    url.searchParams.set('trust', s.order.map((key) => (s.hidden.has(key) ? '~' : '') + key).join(','));
  } else url.searchParams.delete('trust');
  history.replaceState(history.state, '', url.toString().replace(/%2C/g, ',').replace(/%7E/gi, '~'));
}

function render(section, focus) {
  const s = state.get(section);
  const list = section.querySelector('.trust-settings__list');
  const prefix = section.querySelector('.trust-settings__panel').id;
  list.innerHTML = s.order.map((key, i) => `
    <li class="trust-settings__item${s.hidden.has(key) ? ' is-hidden' : ''}" draggable="true" data-key="${key}">
      <span class="icon icon--menu trust-settings__handle" aria-hidden="true"></span>
      <input type="checkbox" id="${prefix}-${key}"${s.hidden.has(key) ? '' : ' checked'}>
      <label for="${prefix}-${key}">${nameOf(key)}</label>
      <button class="button button--sm button--ghost" type="button" aria-label="Move ${nameOf(key)} up" aria-disabled="${i === 0}" data-move="-1"><span class="button__icon icon icon--expand-less" aria-hidden="true"></span></button>
      <button class="button button--sm button--ghost" type="button" aria-label="Move ${nameOf(key)} down" aria-disabled="${i === s.order.length - 1}" data-move="1"><span class="button__icon icon icon--expand-more" aria-hidden="true"></span></button>
    </li>`).join('');
  if (focus) list.querySelector(focus)?.focus();
}

const say = (section, text) => { section.querySelector('.trust-settings__status').textContent = text; };
function open(box, value) {
  box.querySelector('.trust-settings__toggle').setAttribute('aria-expanded', String(value));
  box.querySelector('.trust-settings__panel').hidden = !value;
}

document.addEventListener('click', (event) => {
  const box = boxOf(event.target);
  // A click outside closes an open panel.
  document.querySelectorAll('.trust-settings__toggle[aria-expanded="true"]').forEach((toggle) => {
    if (toggle.closest('.trust-settings') !== box) open(toggle.closest('.trust-settings'), false);
  });
  if (!box) return;
  const section = sectionOf(box);
  const s = state.get(section);
  if (event.target.closest('.trust-settings__toggle')) {
    open(box, box.querySelector('.trust-settings__panel').hidden);
    return;
  }
  if (event.target.closest('[data-trust-close]')) { open(box, false); box.querySelector('.trust-settings__toggle').focus(); return; }
  if (event.target.closest('[data-trust-reset]')) {
    s.order = [...s.initial];
    s.hidden.clear();
    apply(section);
    render(section);
    say(section, 'The rows are back as built');
    return;
  }
  const button = event.target.closest('[data-move]');
  if (!button || button.getAttribute('aria-disabled') === 'true') return;
  const key = button.closest('[data-key]').dataset.key;
  const from = s.order.indexOf(key);
  s.order.splice(from, 1);
  s.order.splice(from + Number(button.dataset.move), 0, key);
  apply(section);
  render(section, `[data-key="${key}"] [data-move="${button.dataset.move}"]`);
  say(section, `${nameOf(key)} moved to place ${s.order.indexOf(key) + 1} of ${s.order.length}`);
});

document.addEventListener('change', (event) => {
  const box = boxOf(event.target);
  const item = event.target.closest?.('.trust-settings__item');
  if (!box || !item) return;
  const section = sectionOf(box);
  const s = state.get(section);
  const { key } = item.dataset;
  if (event.target.checked) s.hidden.delete(key); else s.hidden.add(key);
  item.classList.toggle('is-hidden', !event.target.checked);
  apply(section);
  say(section, `${nameOf(key)} ${event.target.checked ? 'shown' : 'hidden'}`);
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  const toggle = document.querySelector('.trust-settings__toggle[aria-expanded="true"]');
  if (!toggle) return;
  open(toggle.closest('.trust-settings'), false);
  toggle.focus();
});

// Drag and drop: the dragged row moves in the list as the pointer goes; the section follows on drop.
let dragged = null;
document.addEventListener('dragstart', (event) => {
  dragged = event.target.closest?.('.trust-settings__item');
  if (!dragged) return;
  event.dataTransfer.effectAllowed = 'move';
  event.dataTransfer.setData('text/plain', dragged.dataset.key);
  requestAnimationFrame(() => dragged?.classList.add('is-dragging'));
});
document.addEventListener('dragover', (event) => {
  if (!dragged) return;
  const over = event.target.closest?.('.trust-settings__item');
  if (!over || over.parentNode !== dragged.parentNode) return;
  event.preventDefault();
  if (over === dragged) return;
  const box = over.getBoundingClientRect();
  over[event.clientY > box.top + box.height / 2 ? 'after' : 'before'](dragged);
});
document.addEventListener('drop', (event) => { if (dragged) event.preventDefault(); });
document.addEventListener('dragend', () => {
  if (!dragged) return;
  const section = sectionOf(dragged);
  const { key } = dragged.dataset;
  dragged.classList.remove('is-dragging');
  const s = state.get(section);
  s.order = [...dragged.parentNode.children].map((item) => item.dataset.key);
  dragged = null;
  apply(section);
  render(section);
  say(section, `${nameOf(key)} moved to place ${s.order.indexOf(key) + 1} of ${s.order.length}`);
});

const setUpAll = () => document.querySelectorAll('.trust--v2').forEach(setUp);
new MutationObserver(setUpAll).observe(document.body, { childList: true, subtree: true });
setUpAll();
