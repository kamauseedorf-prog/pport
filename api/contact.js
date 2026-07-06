const sendgrid = require('@sendgrid/mail');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
  try {
    const { name, email, message, hp, recaptcha_token } = req.body || {};

    // Honeypot
    if (hp) return res.status(400).json({ error: 'Bot detected' });
    if (!name || !email || !message) return res.status(400).json({ error: 'Missing fields' });

    // Optional reCAPTCHA verification
    if (process.env.RECAPTCHA_SECRET) {
      try {
        const verify = await fetch('https://www.google.com/recaptcha/api/siteverify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: `secret=${encodeURIComponent(process.env.RECAPTCHA_SECRET)}&response=${encodeURIComponent(recaptcha_token || '')}`
        });
        const v = await verify.json();
        if (!v.success || (v.score !== undefined && v.score < 0.3)) {
          return res.status(400).json({ error: 'reCAPTCHA failed' });
        }
      } catch (e) { console.warn('reCAPTCHA verify error', e); }
    }

    // Simple in-memory rate limiter per email
    if (!global._contactRate) global._contactRate = new Map();
    const key = email;
    const now = Date.now();
    const windowMs = Number(process.env.RATE_WINDOW_MS || 60000);
    const maxHits = Number(process.env.RATE_MAX || 6);
    const entry = global._contactRate.get(key) || { count: 0, start: now };
    if (now - entry.start < windowMs) {
      entry.count += 1;
      if (entry.count > maxHits) return res.status(429).json({ error: 'Rate limit' });
    } else { entry.count = 1; entry.start = now; }
    global._contactRate.set(key, entry);

    if (process.env.TEST_MODE === '1') {
      console.log('TEST_MODE: api/contact payload', req.body);
      return res.status(200).json({ ok: true, test: true });
    }

    // Optional Supabase storage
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
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('api/contact error', err);
    return res.status(500).json({ error: err.message || 'send failed' });
  }
};
