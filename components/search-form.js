// Search form (#117): the trip type switches the dates — Round-trip shows the range, One-way one date. The departure
// carries over between the trip types; a return before the new departure moves to the departure day. The search
// itself is not wired: the submit button only stops the page reload. Pages are inserted into index.html, so events
// are delegated.
// Multi-city (#231): a form with .search-form__multi (Home) turns into a request for a price — flights (route md and
// one date each), Add a flight up to five, every flight after the first with its title and a remove button, then
// Name*, Email*, Phone* (checked as in the contact form, contact-form.js); the form loses role="search" and is named
// "Get a price quote". The first flight takes the route and the departure of the form and gives them back when the
// trip type changes again; a new flight starts where the one before it lands, on its day. A form without the block
// shows one date for Multi-city, as One-way.

// The range is two fields (.input-pair) or one field with both dates (.date--range, #230).
import { fill } from './date.js?v=0b6ad22a';
import { setPlace } from './route.js?v=c7837602';

const MAX_FLIGHTS = 5;

const fieldOf = (part) => part.querySelector('.input__field');
const calendarOf = (part) => document.getElementById(fieldOf(part).getAttribute('aria-controls'));
const places = (route) => [...route.querySelectorAll('.route__field')].map((field) => field.dataset.value);
const setPlaces = (route, values) => route.querySelectorAll('.route__field').forEach((field, i) => setPlace(field, values[i]));

// rt — the range, one — one date (One-way, or Multi-city without the block), mc — the flights.
const kindOf = (form, trip) => {
  if (trip === 'RT') return 'rt';
  return trip === 'MC' && form.querySelector('.search-form__multi') ? 'mc' : 'one';
};

function parts(form) {
  return {
    route: form.querySelector(':scope > .route'),
    range: form.querySelector('.search-form__dates'),
    single: form.querySelector('.search-form__date'),
    flights: form.querySelector('.search-form__flights'),
  };
}

// The departure of the current kind: the field keeps its date in data-date, or its calendar does.
function departureOf(form, kind) {
  const { range, single, flights } = parts(form);
  if (kind === 'mc') return flights.querySelector('.date .input__field').dataset.date;
  if (kind === 'one') return fieldOf(single).dataset.date ?? calendarOf(single).dataset.start;
  return calendarOf(range).dataset.start;
}

document.addEventListener('menu-change', (event) => {
  const { opener, option } = event.detail;
  const form = opener.closest('.search-form');
  if (!form || opener.dataset.name !== 'Trip type') return;
  const before = form.dataset.trip ?? 'rt';
  const kind = kindOf(form, option.dataset.value);
  if (kind === before) return; // the same kind of fields
  form.dataset.trip = kind;

  const { route, range, single, flights } = parts(form);
  const start = departureOf(form, before);
  if (kind === 'rt') {
    const calendar = calendarOf(range);
    calendar.dataset.start = start;
    if (!calendar.dataset.end || calendar.dataset.end < start) calendar.dataset.end = start;
    fill(fieldOf(range), start, calendar.dataset.end);
  } else if (kind === 'one') {
    calendarOf(single).dataset.start = start;
    fill(fieldOf(single), start);
  } else {
    setPlaces(flights.querySelector('.route'), places(route));
    fill(flights.querySelector('.date .input__field'), start);
  }
  if (before === 'mc') setPlaces(route, places(flights.querySelector('.route')));

  range.hidden = kind !== 'rt';
  single.hidden = kind !== 'one';
  multiCity(form, kind === 'mc');
});

// Multi-city is a request for a price, not a search (#231): the name, the role and the check change with it. The look
// is CSS (.search-form--multi-city): the parts of the search hide, the flights and the contacts show.
function multiCity(form, on) {
  form.dataset.searchLabel ??= form.getAttribute('aria-label');
  form.classList.toggle('search-form--multi-city', on);
  form.noValidate = on;
  if (on) {
    form.removeAttribute('role');
    form.setAttribute('aria-label', 'Get a price quote');
  } else {
    form.setAttribute('role', 'search');
    form.setAttribute('aria-label', form.dataset.searchLabel);
  }
}

// The flights after the first: the title, the remove button and the names follow their place.
function renumber(form) {
  const flights = [...form.querySelectorAll('.search-form__flight')];
  flights.forEach((flight, i) => {
    if (i === 0) return;
    flight.querySelector('.search-form__flight-title').textContent = `Flight ${i + 1}`;
    flight.querySelector('.search-form__remove').setAttribute('aria-label', `Remove flight ${i + 1}`);
  });
  form.querySelector('.search-form__add').hidden = flights.length >= MAX_FLIGHTS;
}

function addFlight(form) {
  const list = form.querySelector('.search-form__flights');
  if (list.children.length >= MAX_FLIGHTS) return;
  const first = list.querySelector('.search-form__flight');
  const last = list.lastElementChild;
  const id = Number(form.dataset.flightId ?? 1) + 1; // ids stay unique after a removal
  form.dataset.flightId = id;
  const prefix = first.querySelector('[id]').id.replace(/flight-1-.*/, '');

  const flight = first.cloneNode(true);
  const rename = (value) => value.replaceAll('flight-1-', `flight-${id}-`);
  flight.querySelectorAll('[id]').forEach((el) => { el.id = rename(el.id); });
  flight.querySelectorAll('[aria-labelledby]').forEach((el) => el.setAttribute('aria-labelledby', rename(el.getAttribute('aria-labelledby'))));
  flight.dataset.flight = id;
  flight.removeAttribute('aria-label');
  flight.setAttribute('aria-labelledby', `${prefix}flight-${id}-title`);
  flight.insertAdjacentHTML('afterbegin', `<div class="search-form__flight-header">
    <p class="search-form__flight-title" id="${prefix}flight-${id}-title"></p>
    <button class="button button--sm button--secondary search-form__remove" type="button"><span class="button__icon icon icon--close" aria-hidden="true"></span></button>
  </div>`);
  flight.querySelectorAll('.input__supporting').forEach((el) => el.remove());

  // A new flight starts where the one before it lands, on its day.
  setPlaces(flight.querySelector('.route'), [places(last.querySelector('.route'))[1], '']);
  const date = last.querySelector('.date .input__field').dataset.date;
  fill(flight.querySelector('.date .input__field'), date);

  list.append(flight);
  renumber(form);
  flight.querySelector('.route__field').focus();
}

document.addEventListener('click', (event) => {
  const add = event.target.closest('.search-form__add');
  if (add) {
    addFlight(add.closest('.search-form'));
    return;
  }
  const remove = event.target.closest('.search-form__remove');
  if (!remove) return;
  const form = remove.closest('.search-form');
  remove.closest('.search-form__flight').remove();
  renumber(form);
  form.querySelector('.search-form__add').focus();
});

document.addEventListener('submit', (event) => {
  if (event.target.matches('.search-form')) event.preventDefault();
});
