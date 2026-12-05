// Runs after `astro build`. For the Cloudflare build, writes the files that must sit at the root of
// the Worker's assets directory (site/), outside the /photos/ folder Astro builds into.
import { readFile, writeFile } from 'node:fs/promises';

if (process.env.GITHUB_ACTIONS === 'true') process.exit(0);

// photos.iamsushant.dev/ was the gallery's address for a day. Only the subdomain can request "/" from
// this Worker (the main domain sends just /photos* here), so this can't loop.
await writeFile('site/_redirects', '/  https://iamsushant.dev/photos/  301\n');

// The page ships no JavaScript (the lightbox is CSS :target), so the CSP forbids scripts outright, as on
// the portfolio. JSON-LD is a data block, not a script. Fail the build if an executable script appears,
// rather than deploying a page the CSP would break.
const html = await readFile('site/photos/index.html', 'utf8');
const scripts = [...html.matchAll(/<script\b([^>]*)>/g)].filter(([, attrs]) => !/type="application\/ld\+json"/.test(attrs));
if (scripts.length > 0) throw new Error(`site/photos/index.html has ${scripts.length} script(s), but the CSP sets script-src 'none'`);

const csp = [
  "default-src 'self'",
  "script-src 'none'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "base-uri 'self'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join('; ');

await writeFile(
  'site/_headers',
  `# Astro fingerprints these files, so a changed file gets a new name.
/photos/_astro/*
  Cache-Control: public, max-age=31536000, immutable

# The same security headers as the portfolio.
/photos/*
  Content-Security-Policy: ${csp}
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
`,
);
console.log("Wrote site/_headers (script-src 'none')");
