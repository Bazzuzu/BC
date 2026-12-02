// Video cards (#195, #196): the button of a card opens the shared video dialog (modal.js: aria-haspopup="dialog"
// aria-controls); on "modal-open" the player gets the video of that card — youtube-nocookie.com, from data-start
// seconds, playing — and the dialog takes the name of the card; on "modal-close" the player is emptied, so the video
// stops. A row of video cards (.trust__videos) opens in the middle, as in Figma: two cards whole, the ends cut; it is
// centered once, when it first gets a width (pages and tabs are inserted and shown later). Events are delegated:
// pages are inserted into index.html.

const VIDEO_HOST = 'https://www.youtube-nocookie.com/embed/';

document.addEventListener('modal-open', (event) => {
  const dialog = event.target;
  if (!dialog.matches?.('.video-dialog')) return;
  const button = dialog.opener;
  const name = button?.closest('.video-card')?.querySelector('.heading-group__title')?.textContent.trim() ?? '';
  const title = dialog.querySelector('.video-dialog__title');
  if (title) title.textContent = name;
  const player = dialog.querySelector('.video-dialog__player');
  const start = Math.max(0, Math.floor(Number(button?.dataset.start) || 0));
  player.title = name ? `${name} about Business-Class.com` : 'Video';
  player.src = `${VIDEO_HOST}${encodeURIComponent(button?.dataset.video ?? '')}?start=${start}&autoplay=1`;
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
  const middle = row.children[Math.floor((row.children.length - 1) / 2)];
  if (document.documentElement.dataset.breakpoint === 'mobile' && middle) {
    row.scrollLeft += middle.getBoundingClientRect().left - row.getBoundingClientRect().left;
  } else {
    row.scrollLeft = (row.scrollWidth - row.clientWidth) / 2;
  }
}
// A row with a width is centered at once; a hidden one (a closed tab) — when it gets its width.
const sized = new ResizeObserver((entries) => entries.forEach(({ target }) => center(target)));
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
document.addEventListener('scroll', (event) => {
  if (event.target.matches?.('.trust__videos')) loop(event.target);
}, true);

const setUp = () => document.querySelectorAll('.trust__videos').forEach((row) => {
  center(row);
  if (!centered.has(row)) sized.observe(row);
});
new MutationObserver(setUp).observe(document.body, { childList: true, subtree: true });
setUp();
