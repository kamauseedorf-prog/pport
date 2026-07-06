const sendgrid = require('@sendgrid/mail');

exports.handler = async function(event, context) {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }
  try {
    // For local tests set TEST_MODE=1 to skip sending emails and storage
    const data = JSON.parse(event.body || '{}');
    const { name, email, message, hp, recaptcha_token } = data;

    // Honeypot check
    if (hp) return { statusCode: 400, body: JSON.stringify({ error: 'Bot detected' }) };

    if (!name || !email || !message) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Missing fields' }) };
    }

    // Optional reCAPTCHA server-side verification
    if (process.env.RECAPTCHA_SECRET) {
      try {
        const verify = await fetch('https://www.google.com/recaptcha/api/siteverify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: `secret=${encodeURIComponent(process.env.RECAPTCHA_SECRET)}&response=${encodeURIComponent(recaptcha_token || '')}`
        });
        const v = await verify.json();
        if (!v.success || (v.score !== undefined && v.score < 0.3)) {
          return { statusCode: 400, body: JSON.stringify({ error: 'reCAPTCHA failed' }) };
        }
      } catch (rcerr) {
        console.warn('reCAPTCHA verify error', rcerr);
      }
    }

    // Simple in-memory rate limiter per email for quick protection (not persistent across instances)
    if (!global._contactRate) global._contactRate = new Map();
    const key = email;
    const now = Date.now();
    const windowMs = Number(process.env.RATE_WINDOW_MS || 60000);
    const maxHits = Number(process.env.RATE_MAX || 6);
    const entry = global._contactRate.get(key) || { count: 0, start: now };
    if (now - entry.start < windowMs) {
      entry.count += 1;
      if (entry.count > maxHits) return { statusCode: 429, body: JSON.stringify({ error: 'Rate limit' }) };
    } else {
      entry.count = 1; entry.start = now;
    }
    global._contactRate.set(key, entry);

    // If TEST_MODE -> skip external services
    if (process.env.TEST_MODE === '1') {
      console.log('TEST_MODE: contact payload', data);
      // Optionally store to supabase when in TEST_MODE? skip for safety
      return { statusCode: 200, body: JSON.stringify({ ok: true, test: true }) };
    }

    // Optional persistent storage using Supabase
    if (process.env.SUPABASE_URL && process.env.SUPABASE_KEY) {
      try {
        const { createClient } = require('@supabase/supabase-js');
        const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);
        await sb.from('contacts').insert([{ name, email, message, created_at: new Date().toISOString() }]);
      } catch (serr) { console.warn('Supabase store failed', serr); }
    }

    sendgrid.setApiKey(process.env.SENDGRID_API_KEY || '');
    const msg = {
      to: process.env.MAIL_TO,
      from: process.env.MAIL_FROM || 'no-reply@seedorfkamau.com',
      subject: `Website contact from ${name}`,
      text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
      html: `<p><strong>Name:</strong> ${name}</p><p><strong>Email:</strong> ${email}</p><p>${message.replace(/\n/g,'<br>')}</p>`,
    };

    await sendgrid.send(msg);
    return { statusCode: 200, body: JSON.stringify({ ok: true }) };
  } catch (err) {
    console.error('contact error', err);
    return { statusCode: 500, body: JSON.stringify({ error: err.message || 'send failed' }) };
  }
};
