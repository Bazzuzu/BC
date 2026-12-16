// Video cards (#195, #196): the button of a card opens the shared video dialog (modal.js: aria-haspopup="dialog"
// aria-controls); on "modal-open" the player gets the video of that card — youtube-nocookie.com, from data-start
// seconds, playing — and the dialog takes the name of the card; on "modal-close" the player is emptied, so the video
// stops. A row of video cards (.trust__videos) opens in the middle, as in Figma: two cards whole, the ends cut; it is
// centered once, when it first gets a width (pages and tabs are inserted and shown later). Events are delegated:
// pages are inserted into index.html. A card can play a short clip on hover (#265, below).

const VIDEO_HOST = 'https://www.youtube-nocookie.com/embed/';

document.addEventListener('modal-open', (event) => {
  const dialog = event.target;
  if (!dialog.matches?.('.video-dialog')) return;
  const button = dialog.opener;
  const card = button?.closest('.video-card');
  if (card) { hovered.delete(card); focused.delete(card); update(card); }
  const name = button?.closest('.video-card')?.querySelector('.heading-group__title')?.textContent.trim() ?? '';
  const title = dialog.querySelector('.video-dialog__title');
  if (title) title.textContent = name;
  const player = dialog.querySelector('.video-dialog__player');
  const start = Math.max(0, Math.floor(Number(button?.dataset.start) || 0));
  player.title = name ? `${name} about Business-Class.com` : 'Video';
  player.src = `${VIDEO_HOST}${encodeURIComponent(button?.dataset.video ?? '')}?start=${start}&autoplay=1`;
});

// A clip on hover (#265): a card with <video class="video-card__clip"> in its photo plays it — muted, looped, from the
// start — while the pointer is over the card or the keyboard focus is on its button; the clip shows over the photo
// once it plays (.is-playing, video-card.css) and goes when the pointer or the focus leaves. Not on touch (there is no
// hover: a tap opens the dialog) and not with prefers-reduced-motion. The clip is loaded only on the first hover
// (preload="none"). Opening the dialog stops it: the video plays there.
const still = matchMedia('(prefers-reduced-motion: reduce)');
const hovered = new WeakSet();
const focused = new WeakSet();
function update(card) {
  const clip = card?.querySelector('.video-card__clip');
  if (!clip) return;
  if ((hovered.has(card) || focused.has(card)) && !still.matches) {
    if (!clip.paused) return;
    clip.currentTime = 0;
    clip.play().catch(() => {});
  } else {
    clip.pause();
    card.classList.remove('is-playing');
  }
}
// Media events do not bubble: listen on capture. A clip that started after the pointer left stops at once.
document.addEventListener('playing', (event) => {
  if (!event.target.matches?.('.video-card__clip')) return;
  const card = event.target.closest('.video-card');
  if (hovered.has(card) || focused.has(card)) card.classList.add('is-playing');
  else update(card);
}, true);
const cardOf = (target) => target.closest?.('.video-card__play')?.closest('.video-card');
document.addEventListener('pointerover', (event) => {
  const card = cardOf(event.target);
  if (!card || event.pointerType === 'touch' || card.contains(event.relatedTarget)) return;
  hovered.add(card);
  update(card);
});
document.addEventListener('pointerout', (event) => {
  const card = cardOf(event.target);
  if (!card || card.contains(event.relatedTarget)) return;
  hovered.delete(card);
  update(card);
});
document.addEventListener('focusin', (event) => {
  const card = cardOf(event.target);
  if (!card || !event.target.matches(':focus-visible')) return;
  focused.add(card);
  update(card);
});
document.addEventListener('focusout', (event) => {
  const card = cardOf(event.target);
  if (!card) return;
  focused.delete(card);
  update(card);
});

document.addEventListener('modal-close', (event) => {
  if (!event.target.matches?.('.video-dialog')) return;
  event.target.querySelector('.video-dialog__player')?.removeAttribute('src');
});

const centered = new WeakSet();
function center(row) {
  if (centered.has(row) || !row.clientWidth) return;
  centered.add(row);
  // On a phone (#211; Figma: Trust Mobile 360-480) the middle card opens at the left edge of the row, the next one
  // cut by the right edge; wider — the row opens in the middle.
  // Trust v2 (#262, data-video-start="card") — the middle card itself in the middle of the row: three cards on the
  // content grid, the neighbours cut by the edges of the section.
  const middle = row.children[Math.floor((row.children.length - 1) / 2)];
  const box = row.getBoundingClientRect();
  if (document.documentElement.dataset.breakpoint === 'mobile' && middle) {
    row.scrollLeft += middle.getBoundingClientRect().left - box.left;
  } else if (row.dataset.videoStart === 'card' && middle) {
    const card = middle.getBoundingClientRect();
    row.scrollLeft += card.left + card.width / 2 - (box.left + box.width / 2);
  } else {
    row.scrollLeft = (row.scrollWidth - row.clientWidth) / 2;
  }
}
// A row with a width is centered at once; a hidden one (a closed tab) — when it gets its width.
// A row hidden and shown again (the Trust v2 row settings, #267) has lost its scroll: it is centered again.
const sized = new ResizeObserver((entries) => entries.forEach(({ target }) => {
  if (!target.clientWidth) centered.delete(target);
  center(target);
  highlight(target);
}));
// The row goes round (#196): near an end, the card at the other end moves over to it, and the scroll shifts by one
// card, so nothing jumps on screen — after the sixth actor comes the first, before the first the sixth. Cards move,
// they are not copied: every card stays one button with its own name. A row too short to scroll past a card at
// both ends stays as it is.
function loop(row) {
  const first = row.firstElementChild;
  if (!first || row.children.length < 2) return;
  const step = first.getBoundingClientRect().width + (parseFloat(getComputedStyle(row).columnGap) || 0);
  const room = row.scrollWidth - row.clientWidth;
  if (room <= step + step) return;
  const focused = document.activeElement;
  let moved = false;
  // A fast fling can pass more than one card between two scroll events: move until the view is inside again.
  for (let left = 0; left < row.children.length && row.scrollLeft < step; left++, moved = true) {
    row.prepend(row.lastElementChild);
    row.scrollLeft += step;
  }
  for (let right = 0; right < row.children.length && row.scrollLeft > room - step; right++, moved = true) {
    row.append(row.firstElementChild);
    row.scrollLeft -= step;
  }
  if (!moved) return;
  // A moved card loses the focus: give it back without scrolling.
  if (row.contains(focused) && document.activeElement !== focused) focused.focus({ preventScroll: true });
}
// Trust v2 (#263, data-video-start="card"): the card nearest the middle of the row is highlighted (.is-highlighted,
// video-card.css) — it looks hovered, so the row shows that a card plays a video. Once a frame while it scrolls.
const pending = new Set();
function highlight(row) {
  if (row.dataset.videoStart !== 'card' || !row.clientWidth) return;
  const box = row.getBoundingClientRect();
  const middle = box.left + box.width / 2;
  let nearest = null;
  let distance = Infinity;
  for (const card of row.children) {
    const rect = card.getBoundingClientRect();
    const d = Math.abs(rect.left + rect.width / 2 - middle);
    if (d < distance) [nearest, distance] = [card, d];
  }
  for (const card of row.children) card.classList.toggle('is-highlighted', card === nearest);
}
function highlightSoon(row) {
  if (pending.has(row)) return;
  pending.add(row);
  requestAnimationFrame(() => { pending.delete(row); highlight(row); });
}
document.addEventListener('scroll', (event) => {
  if (!event.target.matches?.('.trust__videos')) return;
  loop(event.target);
  highlightSoon(event.target);
}, true);

const setUp = () => document.querySelectorAll('.trust__videos').forEach((row) => {
  // A row moved in the section (the Trust v2 row settings, #267) loses its scroll: back to the start, which the round
  // row never reaches by itself — center it again.
  if (centered.has(row) && row.scrollLeft === 0 && row.scrollWidth > row.clientWidth) centered.delete(row);
  center(row);
  highlight(row);
  if (!centered.has(row) || row.dataset.videoStart === 'card') sized.observe(row);
});
new MutationObserver(setUp).observe(document.body, { childList: true, subtree: true });
setUp();
