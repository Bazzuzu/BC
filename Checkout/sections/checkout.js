// Checkout draft, step 2 (#253): checks the required fields of .checkout-form on Next, the way the contact form does
// (#118, AGENTS.md «Доступность»): aria-invalid="true", the text under the field, the focus on the first field with an
// error; typing a valid value removes the error. Only the fields on screen are checked — the fields of an unchecked
// option are hidden and do not hold the form back. A valid form goes on to data-next (below).

import { showError } from '../components/contact-form.js?v=5735da57';
import { digitsOf, isAmex, templateOf, reformat } from '../components/gift-form.js?v=f2a66960';

const MESSAGES = {
  email: 'Enter an email like name@example.com',
  phone: 'Enter your phone number',
  'first-name': 'Enter the first name as on the passport',
  'last-name': 'Enter the last name as on the passport',
  'redress-country': 'Select the country of issuance',
  'redress-number': 'Enter the redress number',
  'ffn-airline': 'Select the airline program',
  'ffn-number': 'Enter the frequent flyer number',
  'ktn-number': 'Enter the Known Traveler Number',
  'card-name': 'Enter the name as on the card',
  'card-number': 'Enter the card number: 16 digits, 15 for American Express',
  'card-expiry': 'Enter the date like MM/YY',
  'card-csc': 'Enter the 3 or 4 digits from the card',
  country: 'Select the country',
  state: 'Enter the state or province',
  'postal-code': 'Enter the ZIP or postal code',
  city: 'Enter the city',
  'address-line1': 'Enter the street address',
};

document.addEventListener('submit', (event) => {
  const form = event.target;
  if (!form.matches('.checkout-form')) return;
  event.preventDefault();
  // A field hidden since its error (another payment option, an option unchecked) drops the error.
  for (const control of form.querySelectorAll('.input__control[aria-invalid="true"]')) {
    if (!control.checkVisibility() && !control.closest('[data-dob]')) showError(control, '');
  }
  const required = [...form.querySelectorAll('.input__control[required]')].filter((control) => control.checkVisibility());
  const invalid = required.filter((control) => !control.validity.valid);
  for (const control of required) showError(control, invalid.includes(control) ? MESSAGES[control.name] : '');
  invalid[0]?.focus();
});

document.addEventListener('input', (event) => {
  const control = event.target;
  if (control.closest?.('[data-dob]')) return; // the date of birth is checked as one date (below)
  if (control.matches?.('.checkout-form .input__control[aria-invalid="true"]') && control.validity.valid) showError(control, '');
});
document.addEventListener('change', (event) => {
  const control = event.target;
  if (control.closest?.('[data-dob]')) return;
  if (control.matches?.('.checkout-form select.input__control[aria-invalid="true"]') && control.validity.valid) showError(control, '');
});

// Step 3 (#254): the protection plan and the extras go into the price summary — a row per chosen item
// (price per traveler × data-travelers of the summary) and the total; Next asks for a plan (or «No protection»).

const usd = (value) => `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function updateSummary(form) {
  const summary = document.querySelector('.price-summary[data-base]');
  if (!summary) return;
  const travelers = Number(summary.dataset.travelers);
  let total = Number(summary.dataset.base);
  for (const row of summary.querySelectorAll('[data-extra]')) {
    const control = form.querySelector(`[data-extra-for="${row.dataset.extra}"]:checked`);
    const price = Number(control?.dataset.price || 0);
    row.hidden = !price;
    if (!price) continue;
    total += price * travelers;
    row.querySelector('.price-summary__note').textContent = `${control.dataset.name ? `${control.dataset.name}, ` : ''}${travelers} × ${usd(price)}`;
    row.querySelector('dd').textContent = usd(price * travelers);
  }
  summary.querySelector('.price-summary__total strong').textContent = usd(total);
  const pay = document.querySelector('.checkout__pay .button__label');
  if (pay) pay.textContent = `Pay ${usd(total)}`;
}

document.addEventListener('change', (event) => {
  const form = event.target.closest?.('.checkout-form');
  if (!form || !event.target.matches('[data-extra-for]')) return;
  updateSummary(form);
  const error = event.target.closest('.checkout-card')?.querySelector('.checkout-card__error');
  if (error) error.textContent = '';
});

document.addEventListener('submit', (event) => {
  const form = event.target;
  if (!form.matches('.checkout-form')) return;
  for (const plans of form.querySelectorAll('.checkout-plans')) {
    if (plans.querySelector('input:checked')) continue;
    plans.closest('.checkout-card').querySelector('.checkout-card__error').textContent = 'Choose a protection plan or No protection';
    if (!form.querySelector('[aria-invalid="true"]')) plans.querySelector('input').focus();
  }
});

for (const form of document.querySelectorAll('.checkout-form')) updateSummary(form);

// Step 4 (#255): a checkbox that must be checked (the terms) — its error under it, from data-error, the focus on it
// when no field before it has an error.
document.addEventListener('submit', (event) => {
  const form = event.target;
  if (!form.matches('.checkout-form')) return;
  for (const box of form.querySelectorAll('input[type="checkbox"][data-error]')) {
    const error = document.getElementById(box.getAttribute('aria-describedby'));
    error.textContent = box.checked ? '' : box.dataset.error;
    if (!box.checked && !form.querySelector('[aria-invalid="true"], .checkout-card__error:not(:empty):not(#' + error.id + ')')) box.focus();
  }
});
document.addEventListener('change', (event) => {
  const box = event.target;
  if (box.matches?.('.checkout-form input[type="checkbox"][data-error]') && box.checked) {
    document.getElementById(box.getAttribute('aria-describedby')).textContent = '';
  }
});

// Credit card (#258, the Stripe checkout guidance): the number, the expiry and the security code are typed as digits in
// their template (gift-form.js: "1234 1234 1234 1234", American Express "3782 822463 10005", "MM/YY"); the brand is
// recognised from the first digits — the field shows only its logo, the security code asks for 4 digits on American
// Express (the error says where to find them); a
// field is checked when it is left with something in it (not while typing), a valid value removes the error at once;
// the number passes the Luhn check. The other fields are kept as they are on an error.
const BRANDS = [
  ['amex', 'American Express', /^3[47]/],
  ['visa', 'Visa', /^4/],
  ['mastercard', 'Mastercard', /^(5[1-5]|2[2-7])/],
  ['discover', 'Discover', /^6(011|5|4[4-9])/],
];
const brandOf = (digits) => BRANDS.find(([, , start]) => start.test(digits));

function luhn(digits) {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let digit = Number(digits[digits.length - 1 - i]);
    if (i % 2) digit = digit * 2 > 9 ? digit * 2 - 9 : digit * 2;
    sum += digit;
  }
  return sum % 10 === 0;
}

// What is wrong with a card field: '' when it is right, null when it is not a card field.
function cardProblem(control) {
  const digits = digitsOf(control.value);
  const form = control.form;
  switch (control.name) {
    case 'card-number':
      if (!digits) return 'Enter the card number';
      if (digits.length < (isAmex(digits) ? 15 : 16)) return 'Your card number is incomplete';
      return luhn(digits) ? '' : 'Check the card number: one of the digits is wrong';
    case 'card-expiry': {
      if (!digits) return 'Enter the expiration date';
      if (digits.length < 4) return 'Your card’s expiration date is incomplete';
      const month = Number(digits.slice(0, 2));
      const year = 2000 + Number(digits.slice(2));
      if (month < 1 || month > 12) return 'Enter a month from 01 to 12';
      const now = new Date();
      return year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1)
        ? 'Your card’s expiration date is in the past' : '';
    }
    case 'card-csc': {
      const number = digitsOf(form.querySelector('[name="card-number"]')?.value ?? '');
      const length = isAmex(number) ? 4 : 3;
      const where = length === 4 ? 'the 4 digits on the front of the card' : 'the 3 digits on the back of the card';
      if (!digits) return `Enter the security code: ${where}`;
      return digits.length < length ? `Your card’s security code is incomplete: ${where}` : '';
    }
    default:
      return null;
  }
}

function showBrand(input) {
  const brand = brandOf(digitsOf(input.value));
  const images = input.closest('.input__field').querySelector('.input__images');
  for (const img of images.querySelectorAll('img')) img.hidden = Boolean(brand) && img.dataset.brand !== brand[0];
  images.setAttribute('aria-label', brand ? brand[1] : BRANDS.map(([, name]) => name).join(', '));
  const csc = input.form.querySelector('[name="card-csc"]');
  if (csc) csc.setAttribute('placeholder', brand?.[0] === 'amex' ? 'CVV' : 'CVC');
}

document.addEventListener('input', (event) => {
  const control = event.target;
  if (!control.matches?.('.checkout-form .input__control[name^="card-"]') || control.name === 'card-name') return;
  if (templateOf(control.name, digitsOf(control.value))) reformat(control, event);
  if (control.name === 'card-number') showBrand(control);
  if (control.getAttribute('aria-invalid') === 'true' && !cardProblem(control)) showError(control, '');
});
document.addEventListener('focusout', (event) => {
  const control = event.target;
  if (!control.matches?.('.checkout-form .input__control[name^="card-"]') || !control.value.trim()) return;
  const problem = cardProblem(control);
  if (problem !== null) showError(control, problem);
});
document.addEventListener('submit', (event) => {
  const form = event.target;
  if (!form.matches('.checkout-form')) return;
  for (const control of form.querySelectorAll('.input__control[name^="card-"]')) {
    if (!control.checkVisibility()) continue;
    const problem = cardProblem(control);
    if (problem !== null) showError(control, problem);
  }
});

// The postal code field follows the country: «ZIP code» in the United States, «Postal code» elsewhere.
document.addEventListener('change', (event) => {
  const select = event.target;
  if (!select.matches?.('.checkout-form select[name="country"]')) return;
  const label = select.form.querySelector('label[for="billing-postal-code"]');
  if (label) label.firstChild.textContent = select.value === 'United States' ? 'ZIP code' : 'Postal code';
});

// Date of birth (#259; USWDS memorable date, GOV.UK date input): three fields checked as one date — one message for the
// group under it (.checkout-card__error), the wrong fields only get aria-invalid; the message names the rule, not
// "invalid". Checked when the focus leaves the group with all three filled, and on submit; a right date removes the
// message as it is typed. The age is counted on the date of each flight (data-flights), as airlines do: the type of
// the passenger (data-type: adult 12+, child 2–11, infant under 2 — the usual limits; the airline's own are a question
// in BACKLOG.md) must hold on the first flight; when the age crosses a limit before a later flight, a note says so
// (an infant who turns 2 needs a seat back) — a note, not an error: the booking may still go on with the agent.
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const LIMITS = { adult: [12, Infinity, 'an adult', '12 or older'], child: [2, 11, 'a child', '2 to 11 years old'], infant: [0, 1, 'an infant', 'under 2'] };

const shortDate = (date) => `${MONTHS[date.getMonth()].slice(0, 3)} ${date.getDate()}, ${date.getFullYear()}`;
function ageOn(birth, day) {
  let age = day.getFullYear() - birth.getFullYear();
  if (day.getMonth() < birth.getMonth() || (day.getMonth() === birth.getMonth() && day.getDate() < birth.getDate())) age -= 1;
  return age;
}

// { message, fields, note }: what is wrong with the date and which fields to mark; note — the age changes on the trip.
function dobProblem(group) {
  const month = group.querySelector('[name="birth-month"]');
  const day = group.querySelector('[name="birth-day"]');
  const year = group.querySelector('[name="birth-year"]');
  const missing = [[month, 'a month'], [day, 'a day'], [year, 'a year']].filter(([control]) => !control.value.trim());
  if (missing.length === 3) return { message: 'Enter the date of birth', fields: [month, day, year] };
  if (missing.length) {
    const parts = missing.map(([, part]) => part);
    return { message: `Date of birth must include ${parts.join(' and ')}`, fields: missing.map(([control]) => control) };
  }
  if (!/^\d{1,2}$/.test(day.value.trim())) return { message: 'Day must be a number, like 27', fields: [day] };
  if (!/^\d{4}$/.test(year.value.trim())) return { message: 'Year must be 4 digits, like 1988', fields: [year] };
  const birth = new Date(Number(year.value), Number(month.value) - 1, Number(day.value));
  if (birth.getDate() !== Number(day.value) || birth.getMonth() !== Number(month.value) - 1) {
    return { message: `Date of birth must be a real date: ${MONTHS[Number(month.value) - 1]} has no day ${Number(day.value)}`, fields: [day] };
  }
  const today = new Date();
  if (birth > today) return { message: 'Date of birth must be in the past', fields: [month, day, year] };
  if (ageOn(birth, today) > 120) return { message: 'Check the year: date of birth must be after ' + (today.getFullYear() - 121), fields: [year] };

  const flights = (group.dataset.flights ?? '').split(' ').filter(Boolean).map((text) => new Date(`${text}T12:00`));
  const limits = LIMITS[group.dataset.type];
  if (!limits || !flights.length) return { message: '', fields: [] };
  const [min, max, kind, rule] = limits;
  const first = ageOn(birth, flights[0]);
  if (first < min || first > max) {
    return { message: `${group.dataset.passenger} is booked as ${kind}: they must be ${rule} on ${shortDate(flights[0])}`, fields: [month, day, year] };
  }
  const later = flights.slice(1).find((flight) => { const age = ageOn(birth, flight); return age < min || age > max; });
  const note = later
    ? `${group.dataset.passenger} turns ${max + 1} before the flight on ${shortDate(later)}: that flight is ${group.dataset.type === 'infant' ? 'a child fare with a seat' : 'an adult fare'}. Our agent will confirm the fare with you.`
    : '';
  return { message: '', fields: [], note };
}

function showDob(group, { message, fields, note = '' }) {
  const error = group.querySelector('.checkout-card__error');
  error.textContent = message;
  for (const control of group.querySelectorAll('.input__control')) {
    if (fields.includes(control)) {
      control.setAttribute('aria-invalid', 'true');
      control.setAttribute('aria-describedby', error.id);
    } else {
      control.removeAttribute('aria-invalid');
      control.removeAttribute('aria-describedby');
    }
  }
  group.querySelector('.checkout-dob__note').textContent = note;
}

document.addEventListener('focusout', (event) => {
  const group = event.target.closest?.('.checkout-form [data-dob]');
  if (!group || group.contains(event.relatedTarget)) return;
  const filled = [...group.querySelectorAll('.input__control')].every((control) => control.value.trim());
  if (filled || group.querySelector('.checkout-card__error:not(:empty)')) showDob(group, dobProblem(group));
});
for (const type of ['input', 'change']) {
  document.addEventListener(type, (event) => {
    const group = event.target.closest?.('.checkout-form [data-dob]');
    if (!group || !group.querySelector('.checkout-card__error:not(:empty)')) return;
    const problem = dobProblem(group);
    if (!problem.message) showDob(group, problem);
  });
}
document.addEventListener('submit', (event) => {
  const form = event.target;
  if (!form.matches('.checkout-form')) return;
  for (const group of form.querySelectorAll('[data-dob]')) if (group.checkVisibility()) showDob(group, dobProblem(group));
});

// A choice nothing is chosen in advance in (#260: the gender — a guess would pass wrong data on to Secure Flight):
// on submit with nothing chosen, its error (data-required-choice, the element data-error) and aria-invalid on the
// fieldset; choosing removes them.
document.addEventListener('submit', (event) => {
  const form = event.target;
  if (!form.matches('.checkout-form')) return;
  for (const choice of form.querySelectorAll('[data-required-choice]')) {
    if (!choice.checkVisibility()) continue;
    const chosen = choice.querySelector('input:checked');
    document.getElementById(choice.dataset.error).textContent = chosen ? '' : choice.dataset.requiredChoice;
    if (chosen) choice.removeAttribute('aria-invalid');
    else choice.setAttribute('aria-invalid', 'true');
  }
});
document.addEventListener('change', (event) => {
  const choice = event.target.closest?.('.checkout-form [data-required-choice]');
  if (!choice) return;
  document.getElementById(choice.dataset.error).textContent = '';
  choice.removeAttribute('aria-invalid');
});

// The focus goes to the first error on the page, in reading order (#256: on one page a field error may come after the
// plans or before them): a field, the first plan of unchosen plans, the terms checkbox.
document.addEventListener('submit', (event) => {
  const form = event.target;
  if (!form.matches('.checkout-form')) return;
  const targets = [...form.querySelectorAll('.input__control[aria-invalid="true"], .checkout-card__error:not(:empty)')].map((error) => {
    if (!error.matches('.checkout-card__error')) return error;
    return form.querySelector(`[aria-describedby="${error.id}"]`)
      ?? form.querySelector(`[data-error="${error.id}"] input`)
      ?? error.closest('.checkout-card').querySelector('.checkout-plans input');
  });
  targets[0]?.focus();
});

// A form with no errors goes on to the next step, if it is built (data-next on the form). Registered last: it runs
// after the checks above.
document.addEventListener('submit', (event) => {
  const form = event.target;
  if (!form.matches('.checkout-form[data-next]')) return;
  const errors = form.querySelector('[aria-invalid="true"], .checkout-card__error:not(:empty)');
  if (!errors) window.location.href = form.dataset.next;
});
