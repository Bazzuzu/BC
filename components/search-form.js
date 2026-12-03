// Search form (#117): the trip type switches the dates — Round-trip shows the range, One-way and Multi-city one date
// (Multi-city legs — after the design, BACKLOG.md). The departure carries over between the two calendars; a return
// before the new departure moves to the departure day. The search itself is not wired: the submit button only stops
// the page reload. Pages are inserted into index.html, so events are delegated.

// The range is two fields (.input-pair) or one field with both dates (.date--range, #230).
import { fill } from './date.js';

const calendarOf = (field) => document.getElementById(field.querySelector('.input__field').getAttribute('aria-controls'));

document.addEventListener('menu-change', (event) => {
  const { opener, option } = event.detail;
  const form = opener.closest('.search-form');
  if (!form || opener.dataset.name !== 'Trip type') return;
  const range = form.querySelector('.search-form__dates');
  const single = form.querySelector('.search-form__date');
  const oneDate = option.dataset.value !== 'RT';
  if (single.hidden === !oneDate) return; // the same kind of dates

  const rangeField = range.querySelector('.input__field');
  const rangeCalendar = calendarOf(range);
  const singleCalendar = calendarOf(single);
  if (oneDate) {
    singleCalendar.dataset.start = rangeCalendar.dataset.start;
    fill(single.querySelector('.input__field'), singleCalendar.dataset.start);
  } else {
    const start = singleCalendar.dataset.start;
    rangeCalendar.dataset.start = start;
    if (!rangeCalendar.dataset.end || rangeCalendar.dataset.end < start) rangeCalendar.dataset.end = start;
    fill(rangeField, start, rangeCalendar.dataset.end);
  }
  range.hidden = oneDate;
  single.hidden = !oneDate;
});

document.addEventListener('submit', (event) => {
  if (event.target.matches('.search-form')) event.preventDefault();
});
