// Confirmation emails through Resend. RESEND_API_KEY is a Cloudflare secret; until it is set nothing is sent.
const SITE = 'https://www.tdpgermany.org';
const MAP = 'https://www.google.com/maps/search/?api=1&query=Weihenstephaner+Str.+10%2C+81673+M%C3%BCnchen';
const CONTACT = 'tdpgermany77@gmail.com';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
// Anyone can type into the form, so a "name" that looks like a link or address is never emailed.
const safeName = (s) => (/[/@<>]|www\.|\.(com|net|org|info|io|xyz|ru|de|in)\b/i.test(s) ? 'Guest' : s.replace(/\s+/g, ' '));

export function confirmation(row) {
  const name = safeName(row.name);
  const details = [
    ['Name', name],
    ['Dinner', row.diet === 'Vegetarian' ? 'Vegetarian' : 'Non-vegetarian'],
    ['Children', row.children ? String(row.children) : 'None'],
  ];
  const event = [
    ['Date', 'Saturday, 16 January 2027'],
    ['Time', '6 PM to 9 PM'],
    ['Venue', 'Weihenstephaner Str. 10, 81673 München'],
  ];
  const guests = [
    ['Dr. Pilli Guru Raja Garu', 'Global NRI TDP President'],
    ['Dr. Vemuru Ravi Kumar Garu', 'APNRTS President'],
  ];
  const rows = (list) => list.map(([k, v]) => `<tr><td width="96" style="padding:7px 0;color:#75664f;font-size:15px;vertical-align:top">${k}</td><td style="padding:7px 0;color:#1f1608;font-size:16px;font-weight:bold;vertical-align:top">${esc(v)}</td></tr>`).join('');
  const table = 'role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"';

  const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>Your participation is confirmed</title></head>
<body style="margin:0;padding:0;background:#fdf3df">
<div style="display:none;max-height:0;overflow:hidden">See you in Munich on Saturday, 16 January 2027, 6 PM to 9 PM.</div>
<table ${table} bgcolor="#fdf3df"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:14px;overflow:hidden;font-family:'Segoe UI',Helvetica,Arial,sans-serif">
<tr><td height="6" style="height:6px;line-height:6px;font-size:0;background:#ffc72c">&nbsp;</td></tr>
<tr><td align="center" bgcolor="#c81d11" style="background:#c81d11;padding:30px 28px 32px">
<img src="${SITE}/logos/tdp-germany-logo-email.png" width="84" height="84" alt="NRI TDP Germany" style="display:block;border:0;margin:0 auto 16px">
<h1 style="margin:0;color:#ffffff;font-size:30px;line-height:1.2">Welcome to Germany!</h1>
<p style="margin:10px 0 0;color:#ffe9a8;font-size:17px;line-height:1.45">NRI TDP Germany proudly welcomes you to Munich</p>
</td></tr>
<tr><td style="padding:30px 32px 6px;color:#1f1608;font-size:16px;line-height:1.6">
<p style="margin:0 0 14px">Dear ${esc(name)},</p>
<p style="margin:0 0 14px;font-size:20px;line-height:1.4;font-weight:bold;color:#b3170c">We have confirmed your participation.</p>
<p style="margin:0">Thank you for registering for our Meet &amp; Greet. We look forward to spending the evening with you.</p>
</td></tr>
<tr><td style="padding:20px 32px 4px"><a href="${SITE}/meet-greet.html"><img src="${SITE}/eventsandgallery/upcomingevents/meet-greet-2027/web/poster.jpg" width="536" alt="Meet &amp; Greet poster, Munich, 16 January 2027" style="display:block;width:100%;height:auto;border:0;border-radius:10px"></a></td></tr>
<tr><td style="padding:20px 32px 0">
<h2 style="margin:0 0 6px;font-size:18px;color:#1f1608">Event details</h2>
<table ${table}>${rows(event)}</table>
</td></tr>
<tr><td style="padding:14px 32px 4px"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="#c81d11" style="background:#c81d11;border-radius:8px"><a href="${MAP}" style="display:inline-block;padding:13px 24px;color:#ffffff;font-size:16px;font-weight:bold;text-decoration:none">Open the venue in Google Maps</a></td></tr></table></td></tr>
<tr><td style="padding:22px 32px 0">
<h2 style="margin:0 0 6px;font-size:18px;color:#1f1608">Meet our guests</h2>
${guests.map(([n, t]) => `<p style="margin:0 0 8px;font-size:16px;line-height:1.45;color:#1f1608"><b>${n}</b><br><span style="color:#75664f">${t}</span></p>`).join('')}
</td></tr>
<tr><td style="padding:14px 32px 0">
<h2 style="margin:0 0 6px;font-size:18px;color:#1f1608">Your registration</h2>
<table ${table}>${rows(details)}</table>
</td></tr>
<tr><td style="padding:18px 32px 30px;color:#1f1608;font-size:16px;line-height:1.6">
<p style="margin:0 0 16px;padding:14px 18px;background:#fdf3df;border-radius:8px">Questions, corrections or a change of plans? Please write to us at<br><a href="mailto:${CONTACT}" style="color:#b3170c;font-size:18px;font-weight:bold">${CONTACT}</a></p>
<p style="margin:0">See you in Munich!<br><b>Team NRI TDP Germany</b></p>
</td></tr>
<tr><td align="center" bgcolor="#1f1608" style="background:#1f1608;padding:20px 28px;color:#d9ccb4;font-size:13px;line-height:1.6">
You received this email because this address was used to register for the Meet &amp; Greet. If that was not you, write to <a href="mailto:${CONTACT}" style="color:#ffc72c">${CONTACT}</a> and we will delete the registration.<br>
<a href="${SITE}" style="color:#ffc72c">www.tdpgermany.org</a> &nbsp;·&nbsp; <a href="${SITE}/privacy.html" style="color:#ffc72c">Privacy Policy</a>
</td></tr>
</table></td></tr></table></body></html>`;

  const lines = (list) => list.map(([k, v]) => `${k}: ${v}`).join('\n');
  const text = `WELCOME TO GERMANY!
NRI TDP Germany proudly welcomes you to Munich.

Dear ${name},

We have confirmed your participation. Thank you for registering for our Meet & Greet. We look forward to spending the evening with you.

EVENT DETAILS
${lines(event)}
Map: ${MAP}

MEET OUR GUESTS
${guests.map((g) => g.join(', ')).join('\n')}

YOUR REGISTRATION
${lines(details)}

Questions, corrections or a change of plans? Please write to us at ${CONTACT}

See you in Munich!
Team NRI TDP Germany

You received this email because this address was used to register for the Meet & Greet. If that was not you, write to ${CONTACT} and we will delete the registration.
${SITE} | Privacy Policy: ${SITE}/privacy.html
`;
  return { subject: 'Confirmed: Meet & Greet in Munich, 16 January 2027', html, text };
}

// Sends one confirmation per row in a single request and records who was emailed. Returns { sent, failed, error }.
export async function sendConfirmations(env, rows) {
  if (!env.RESEND_API_KEY?.trim()) {
    console.error('RESEND_API_KEY is missing or empty');
    return { sent: 0, failed: rows.length, error: 'not_set_up' };
  }
  if (!rows.length) return { sent: 0, failed: 0 };
  // The same rows always give the same key, so a double click or a retry cannot send twice.
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(rows.map((r) => r.id).sort().join()));
  const key = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
  let res, body;
  try {
    res = await fetch(`${env.RESEND_URL || 'https://api.resend.com'}/emails/batch`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY.trim()}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': `meet-greet-2027/${key}`,
        'x-batch-validation': 'permissive',
      },
      body: JSON.stringify(rows.map((r) => ({ from: env.EMAIL_FROM, to: [r.email], reply_to: CONTACT, ...confirmation(r) }))),
    });
    body = await res.json();
  } catch (err) {
    console.error('resend unreachable', err.message);
    return { sent: 0, failed: rows.length, error: 'unreachable' };
  }
  if (!res.ok) {
    console.error('resend refused', res.status, body?.name, body?.message);
    const error = res.status === 401 ? 'invalid_api_key' : body?.name || `http_${res.status}`;
    return { sent: 0, failed: rows.length, error };
  }
  if (body.errors?.length) console.error('resend rejected', JSON.stringify(body.errors).slice(0, 500));
  const bad = new Set((body.errors || []).map((e) => e.index));
  const error = (body.errors || []).some((e) => /domain .* not verified/i.test(e.message)) ? 'domain_not_verified' : 'address';
  const sent = rows.filter((_, i) => !bad.has(i));
  if (sent.length) {
    const stmt = env.DB.prepare("UPDATE meet_greet_2027 SET email_sent_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now') WHERE id = ?");
    await env.DB.batch(sent.map((r) => stmt.bind(r.id)));
  }
  return { sent: sent.length, failed: bad.size, ...(bad.size && { error }) };
}
