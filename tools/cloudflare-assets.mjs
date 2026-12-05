// Runs after `astro build`. For the Cloudflare build, writes the files that must sit at the root of
// the Worker's assets directory (site/), outside the /photos/ folder Astro builds into.
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

if (process.env.GITHUB_ACTIONS === 'true') process.exit(0);

// photos.iamsushant.dev/ was the gallery's address for a day. Only the subdomain can request "/" from
// this Worker (the main domain sends just /photos* here), so this can't loop.
await writeFile('site/_redirects', '/  https://iamsushant.dev/photos/  301\n');

// The page's only script is the inline lightbox. Allow it by hash instead of 'unsafe-inline', so the CSP
// still blocks any other inline script. Data blocks (JSON, JSON-LD) aren't executed and need no hash.
const html = await readFile('site/photos/index.html', 'utf8');
const hashes = [...html.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g)]
  .filter(([, attrs]) => !/type="application\/(ld\+)?json"/.test(attrs))
  .map(([, , body]) => `'sha256-${createHash('sha256').update(body).digest('base64')}'`);
if (hashes.length === 0) throw new Error('No inline script found in site/photos/index.html');

const csp = [
  "default-src 'self'",
  `script-src 'self' ${hashes.join(' ')} https://static.cloudflareinsights.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self' https://cloudflareinsights.com",
  "base-uri 'self'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join('; ');

await writeFile(
  'site/_headers',
  `# Astro fingerprints these files, so a changed file gets a new name.
/photos/_astro/*
  Cache-Control: public, max-age=31536000, immutable

# The same security headers as the portfolio, plus the Cloudflare Web Analytics beacon.
/photos/*
  Content-Security-Policy: ${csp}
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
`,
);
console.log(`Wrote site/_headers (${hashes.length} script hash${hashes.length === 1 ? '' : 'es'})`);
