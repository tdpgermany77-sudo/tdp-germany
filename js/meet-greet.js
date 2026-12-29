/* Meet & Greet registration: sends the form to the Cloudflare Worker in /cloudflare. */
(function () {
  const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
  const API = isLocal ? 'http://localhost:8787/meet-greet' : 'https://tdpgermany-forms.shivadevops5279.workers.dev/meet-greet';

  const form = document.getElementById('mgForm');
  const done = document.getElementById('mgDone');
  const closed = document.getElementById('mgClosed');
  const error = document.getElementById('mgError');
  const button = document.getElementById('mgSubmit');
  let id = null; // kept while retrying, so one person is never saved twice

  const newId = () => {
    const h = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
    return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join('-');
  };

  const showError = (text) => { error.textContent = text; error.hidden = !text; };

  const showClosed = () => { form.hidden = true; closed.hidden = false; };

  const MESSAGES = {
    email: 'Please enter a valid email address',
    phone: 'Please enter a valid phone number',
    consent: 'Please tick this box so we can register you',
  };

  function mark(name, bad) {
    const el = form.querySelector(`[name="${name}"]`);
    const field = el.closest('.mg-field');
    field.classList.toggle('is-invalid', bad);
    form.querySelectorAll(`[name="${name}"]`).forEach((i) => i.setAttribute('aria-invalid', bad));
    let msg = field.querySelector('.mg-msg');
    if (bad && !msg) {
      msg = document.createElement('p');
      msg.className = 'mg-msg';
      field.append(msg);
    }
    if (msg) bad ? (msg.textContent = MESSAGES[name] || 'This is a required question') : msg.remove();
    return el;
  }

  function markAll(names) {
    names.forEach((n) => mark(n, true));
    if (names.length) form.querySelector(`[name="${names[0]}"]`).focus();
  }

  const isBlank = (el) => el.type !== 'radio' && el.type !== 'checkbox' && !el.value.trim();
  const isBad = (el) => el.required && (!el.checkValidity() || isBlank(el));

  form.addEventListener('input', (e) => {
    if (e.target.closest('.is-invalid') && !isBad(e.target)) mark(e.target.name, false);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    showError('');
    const bad = [...form.elements].filter((el) => el.name && isBad(el)).map((el) => el.name);
    if (bad.length) return markAll(bad);

    const data = Object.fromEntries(new FormData(form));
    data.consent = form.elements.consent.checked;
    data.id = id = id || newId();

    button.disabled = true;
    button.textContent = 'Submitting…';
    try {
      const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      const reply = await res.json();
      if (reply.ok) {
        document.getElementById('mgName').textContent = data.name.trim();
        id = null;
        form.reset();
        form.hidden = true;
        done.hidden = false;
        done.focus();
      } else if (reply.error === 'full' && reply.left > 0) {
        const places = reply.left === 1 ? 'Only 1 place is' : `Only ${reply.left} places are`;
        showError(`${places} left, but your registration is for ${1 + Number(data.children)} people including children. Please write to tdpgermany77@gmail.com.`);
      } else if (reply.error === 'full') {
        showClosed();
        closed.focus();
      } else if (reply.fields) {
        markAll(reply.fields);
      } else if (res.status === 429) {
        showError('Too many registrations from this connection. Please wait a minute and submit again.');
      } else {
        showError('Your registration was not saved. Please submit again, or email tdpgermany77@gmail.com.');
      }
    } catch {
      showError('We could not reach the server. Check your internet connection and submit again.');
    } finally {
      button.disabled = false;
      button.textContent = 'Submit';
    }
  });

  // If this check fails the form stays usable; the server refuses entries once it is full.
  fetch(API).then((r) => r.json()).then((s) => { if (s.open === false && done.hidden) showClosed(); }).catch(() => {});

  document.getElementById('mgAgain').addEventListener('click', () => {
    done.hidden = true;
    form.hidden = false;
    form.elements.name.focus();
  });
})();
