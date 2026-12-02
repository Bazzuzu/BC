// Floating menu button (#217, floating-menu.css): on desktop the menu button of the header goes away with it at the
// start of the scroll; when the whole header is above the screen, the button floats — fixed at the top, at the same
// left edge, sliding in. Back up: the button returns to the header when its place there reaches the floating place —
// both are in the same spot then, so the swap is not seen (no animation). An open site menu closes when the button
// floats or returns (the menu is placed for the button where it was). Not on mobile and tablet (data-breakpoint).
// Its color (#218): .is-on-dark while a dark section (.section--inverse) or a hero on a dark photo is under it.
// No work on every scroll frame: IntersectionObserver tells when the header leaves, when the button's place comes back
// and when a dark section enters or leaves the band of the screen where the floating button stands.

const DARK = '.section--inverse, .hero:not(.hero--light)';
const slots = [...document.querySelectorAll('[data-floating-menu]')];
const desktop = () => document.documentElement.dataset.breakpoint === 'desktop';
const px = (token) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(token)) || 0;

function closeMenu(button) {
  const menu = document.getElementById(button.getAttribute('popovertarget'));
  if (menu?.matches(':popover-open')) menu.hidePopover();
}

for (const slot of slots) {
  const button = slot.querySelector('.button');
  const header = slot.closest('header');
  if (!button || !header) continue;
  let bandObserver = null;
  const dark = new Set();

  function float() {
    if (slot.classList.contains('is-floating') || !desktop()) return;
    const box = button.getBoundingClientRect();
    slot.style.setProperty('--floating-menu-width', `${box.width}px`);
    slot.style.setProperty('--floating-menu-height', `${box.height}px`);
    slot.style.setProperty('--floating-menu-left', `${box.left}px`);
    closeMenu(button);
    slot.classList.add('is-floating');
  }

  function land() {
    if (!slot.classList.contains('is-floating')) return;
    closeMenu(button);
    slot.classList.remove('is-floating');
  }

  // The header is gone above the screen — float.
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting && entry.boundingClientRect.bottom <= 0) float();
  }).observe(header);

  // The button's place in the header (the span has a box only while floating) is wholly below the floating place —
  // land. The root starts where the floating button stands: space.component.py.xl from the top.
  function watchPlace() {
    new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio === 1) land();
    }, { rootMargin: `-${px('--space-component-py-xl')}px 0px 0px 0px`, threshold: 1 }).observe(slot);
  }

  // The band of the floating button: from space.component.py.xl down by the button's height.
  function watchBand() {
    bandObserver?.disconnect();
    dark.clear();
    const top = px('--space-component-py-xl');
    const bottom = Math.max(0, innerHeight - top - button.offsetHeight);
    bandObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) dark.add(entry.target);
        else dark.delete(entry.target);
      }
      slot.classList.toggle('is-on-dark', dark.size > 0);
    }, { rootMargin: `-${top}px 0px -${bottom}px 0px` });
    document.querySelectorAll(DARK).forEach((section) => bandObserver.observe(section));
  }

  watchPlace();
  watchBand();

  // A new width: the breakpoint (land on tablet and mobile, float again on desktop if the header is gone), the left
  // edge of the button's place, the band's height.
  let frame = 0;
  addEventListener('resize', () => {
    frame ||= requestAnimationFrame(() => {
      frame = 0;
      if (!desktop()) land();
      else if (header.getBoundingClientRect().bottom <= 0) float();
      if (slot.classList.contains('is-floating')) {
        slot.style.setProperty('--floating-menu-left', `${slot.getBoundingClientRect().left}px`);
      }
      watchBand();
    });
  });
}
