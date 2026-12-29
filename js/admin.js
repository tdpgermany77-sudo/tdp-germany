/* Organiser page: logs in to the Cloudflare Worker and lists Meet & Greet registrations. */
(function () {
  const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
  const API = isLocal ? 'http://localhost:8787/admin/' : 'https://tdpgermany-forms.shivadevops5279.workers.dev/admin/';
  const KEY = 'tdpg-admin';
  const $ = (id) => document.getElementById(id);
  const when = (iso) => new Date(iso).toLocaleString('en-GB', { timeZone: 'Europe/Berlin', dateStyle: 'medium', timeStyle: 'short' });

  const COLUMNS = [
    ['Registered', (r) => when(r.created_at), 'nowrap'],
    ['Name', (r) => r.name],
    ['Gender', (r) => r.gender],
    ['Email', (r) => r.email, '', (r) => `mailto:${r.email}`],
    ['Phone', (r) => r.phone, 'nowrap', (r) => `tel:${r.phone.replace(/[^+\d]/g, '')}`],
    ['Travelling from', (r) => r.travel_from],
    ['Transport', (r) => r.travel_mode],
    ['Dinner', (r) => r.diet],
    ['Children', (r) => String(r.children)],
    ['NRI TDP member', (r) => r.nri_tdp_member],
    ['Confirmation email', (r) => (r.email_sent_at ? when(r.email_sent_at) : 'Not sent'), 'nowrap'],
  ];
  let all = [];
  let emailReady = false;
  let max = 0;
  const people = (n) => (n === 1 ? '1 person' : `${n} people`);

  const el = (tag, text, cls) => {
    const n = document.createElement(tag);
    if (text !== undefined) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  };
  const show = (id, text) => { $(id).textContent = text; $(id).hidden = !text; };

  function view(loggedIn) {
    $('login').hidden = loggedIn;
    $('panel').hidden = !loggedIn;
    $('logout').hidden = !loggedIn;
    if (!loggedIn) { all = []; $('rows').replaceChildren(); $('stats').replaceChildren(); $('search').value = ''; }
  }

  const filtered = () => {
    const q = $('search').value.trim().toLowerCase();
    return all.filter((r) => [r.name, r.email, r.phone, r.travel_from].join(' ').toLowerCase().includes(q));
  };

  function render() {
    const kids = all.reduce((n, r) => n + r.children, 0);
    const count = (key, value) => all.filter((r) => r[key] === value).length;
    const stats = [
      [max ? `Registrations (closes at ${max})` : 'Registrations', all.length], ['Children', kids], ['Total people', all.length + kids],
      ['Vegetarian', count('diet', 'Vegetarian')], ['Non vegetarian', count('diet', 'Non Vegetarian')], ['NRI TDP members', count('nri_tdp_member', 'Yes')],
    ];
    $('stats').replaceChildren(...stats.map(([label, n]) => { const d = el('div'); d.append(el('dt', label), el('dd', n)); return d; }));

    const unsent = all.filter((r) => !r.email_sent_at).length;
    $('mail').hidden = !emailReady || !unsent;
    $('mail').textContent = `Send confirmation to ${people(unsent)}`;
    $('mailInfo').textContent = !emailReady ? 'Confirmation emails are off until Resend is connected in Cloudflare.'
      : unsent ? `${people(unsent)} ${unsent === 1 ? 'has' : 'have'} not received the confirmation email yet.`
        : all.length ? 'Everyone registered has been sent the confirmation email.' : '';

    const list = filtered();
    $('rows').replaceChildren(...list.map((r) => {
      const tr = el('tr');
      COLUMNS.forEach(([, get, cls, href]) => {
        const td = el('td', href ? undefined : get(r), cls);
        if (href) { const a = el('a', get(r)); a.href = href(r); td.append(a); }
        tr.append(td);
      });
      return tr;
    }));
    show('empty', list.length ? '' : all.length ? 'No registration matches your search.' : 'No registrations yet. New ones appear here after someone submits the form.');
  }

  async function load() {
    const token = sessionStorage.getItem(KEY);
    if (!token) return view(false);
    $('refresh').disabled = true;
    try {
      const res = await fetch(API + 'registrations', { headers: { Authorization: `Bearer ${token}` } });
      if (res.status === 401 || res.status === 503) {
        sessionStorage.removeItem(KEY);
        view(false);
        return show('loginError', 'Please log in again.');
      }
      if (!res.ok) throw new Error(res.status);
      const data = await res.json();
      all = data.registrations;
      emailReady = data.emailReady === true;
      max = data.max;
      show('panelError', '');
      show('updated', `Updated ${when(Date.now())}.`);
      view(true);
      render();
    } catch {
      view(true);
      show('panelError', 'The registrations could not be loaded. Check your internet connection and press Refresh.');
    } finally {
      $('refresh').disabled = false;
    }
  }

  $('login').addEventListener('submit', async (e) => {
    e.preventDefault();
    show('loginError', '');
    $('loginBtn').disabled = true;
    try {
      const res = await fetch(API + 'login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: $('pw').value }) });
      if (res.ok) {
        sessionStorage.setItem(KEY, (await res.json()).token);
        $('pw').value = '';
        await load();
      } else {
        show('loginError', { 401: 'That password is not correct.', 429: 'Too many attempts. Please wait a minute.', 503: 'No admin password has been set in Cloudflare yet.' }[res.status] || 'Login failed. Please try again.');
      }
    } catch {
      show('loginError', 'We could not reach the server. Check your internet connection.');
    } finally {
      $('loginBtn').disabled = false;
    }
  });

  $('logout').addEventListener('click', () => { sessionStorage.removeItem(KEY); view(false); });
  $('refresh').addEventListener('click', load);
  $('search').addEventListener('input', render);

  const MAIL_ERRORS = {
    daily_quota_exceeded: "Resend's free daily limit is used up. Send the rest tomorrow.",
    monthly_quota_exceeded: "Resend's free monthly limit is used up.",
    address: 'Resend rejected some addresses. Check the ones still marked "Not sent".',
    domain_not_verified: 'Resend says tdpgermany.org is not verified in the account this API key belongs to.',
    validation_error: 'Resend refused to send. Check that tdpgermany.org is verified in Resend.',
    invalid_api_key: 'The Resend API key is not valid. Set it again in Cloudflare.',
    not_set_up: 'Resend is not connected in Cloudflare yet.',
  };
  $('mail').addEventListener('click', async () => {
    const n = all.filter((r) => !r.email_sent_at).length;
    if (!confirm(`Send the confirmation email to ${people(n)} now? This cannot be undone.`)) return;
    $('mail').disabled = true;
    let problem = '';
    try {
      const res = await fetch(API + 'send-confirmations', { method: 'POST', headers: { Authorization: `Bearer ${sessionStorage.getItem(KEY)}` } });
      const result = await res.json();
      if (res.ok && result.error) problem = `${result.sent} sent, ${result.failed} not sent. ${MAIL_ERRORS[result.error] || `Resend reported: ${result.error}.`}`;
      else if (!res.ok && res.status !== 401) problem = 'The emails could not be sent. Please try again.';
    } catch {
      problem = 'We could not reach the server. Press Refresh to see which emails were sent.';
    }
    await load();
    if (problem) show('panelError', problem);
    $('mail').disabled = false;
  });

  $('csv').addEventListener('click', () => {
    // A leading apostrophe stops spreadsheets from running text such as "=..." as a formula.
    const cell = (v) => `"${(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
    const lines = [COLUMNS.map(([h]) => cell(h)), ...filtered().map((r) => COLUMNS.map(([, get]) => cell(get(r))))];
    const a = el('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + lines.map((l) => l.join(',')).join('\r\n')], { type: 'text/csv' }));
    a.download = `meet-greet-registrations-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  $('head').append(...COLUMNS.map(([h]) => { const th = el('th', h); th.scope = 'col'; return th; }));
  load();
})();
