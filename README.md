# Seedorf Kamau — Personal Portfolio

This is a modern, responsive, fast-loading personal portfolio template for Seedorf Kamau. It focuses on security-minded, performance-first design with sleek UI.

Quick start

Install nothing — open `index.html` in a browser, or run a simple local server:

```bash
# Serve with Python
python -m http.server 8000

# Or with npm (npx will fetch a small static server):
npx http-server -c-1
```

Files
- `index.html` — Main page
- `src/styles.css` — Styles
- `src/script.js` — Interactions (theme, tilt, lazy load)
- `assets/` — Logo and placeholder project images

Next steps
- Replace placeholder images and text with real content.
- Add analytic and contact backend (optional).
- Deploy to Netlify, Vercel, or GitHub Pages.

Notes on features implemented
- Responsive mobile menu and accessible controls
- Light/dark theming persisted to `localStorage`
- Reveal-on-scroll animations (respects `prefers-reduced-motion`)
- Lazy-loaded images for performance

CI & Deployment

- GitHub Pages: a workflow is included at `.github/workflows/deploy.yml` that publishes the repository root on pushes to `main` (uses the default `GITHUB_TOKEN`). Enable Pages in your repository settings.
- Netlify: `netlify.toml` included — connect your repo in Netlify and set the publish directory to the repository root.
- Vercel: `vercel.json` included for easy import to Vercel (static build). No build step required.

Security and performance notes
- The provided `netlify.toml` adds basic security headers. When deploying elsewhere, add similar headers via platform settings.
- For production, replace placeholder SVGs with optimized images (AVIF/WebP) and consider adding a small build step to precompress assets.

Contact backend (serverless)

This template includes two serverless handler implementations you can use:

- Netlify function: `netlify/functions/contact.js` — posts to `/.netlify/functions/contact`.
- Vercel API route: `api/contact.js` — posts to `/api/contact`.

Both handlers use SendGrid to deliver messages. Set these environment variables in your deployment platform:

- `SENDGRID_API_KEY` — your SendGrid API key
- `MAIL_TO` — destination email address (e.g. your inbox)
- `MAIL_FROM` — optional sender address (defaults to `no-reply@seedorfkamau.com`)

Optional security & storage enhancements

- `RECAPTCHA_SECRET` — if set, server-side reCAPTCHA verification will be performed (server expects a `recaptcha_token` field in the POST body). Use reCAPTCHA v3 or v2 as you prefer and add client-side token handling if you enable this.
- `SUPABASE_URL` and `SUPABASE_KEY` — if provided, submissions will be stored in a Supabase table named `contacts` (columns: `name`, `email`, `message`, `created_at`).
- Rate limiting: basic in-memory rate limiting is active by default. Configure `RATE_WINDOW_MS` and `RATE_MAX` environment variables to tune. For production use, replace with a Redis-backed limiter.
- For local safe testing set `TEST_MODE=1` to skip sending emails and storage.

Local testing

Install dependencies:

```bash
npm install
```

Run a local static server to serve the frontend and use a tool like `netlify-cli` or Vercel CLI to invoke serverless functions locally. Example using `netlify-cli`:

```bash
npx netlify dev
```

If you don't want a server backend, the form still falls back to opening the user's mail client.

Running the included contact handler tests (no email sent)

The repository includes a small test harness that invokes both serverless handlers in `TEST_MODE` so no real emails are sent. To run:

```bash
npm install
node tests/run-contact-tests.js
```

You should see JSON responses from both the Netlify function and the Vercel API route.

