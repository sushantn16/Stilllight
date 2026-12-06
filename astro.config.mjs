// @ts-check
import { defineConfig } from 'astro/config';

// One codebase, two builds:
// - Cloudflare (default): served at iamsushant.dev/photos/. The base is /photos/, and the output goes to
//   site/photos/ so the files sit at the same path inside the Worker's assets directory (site/).
// - GitHub Pages (GITHUB_ACTIONS=true): the old sushantn16.github.io/Stilllight/ address, which now only
//   redirects to the new one.
const onGitHubPages = process.env.GITHUB_ACTIONS === 'true';
const repo = process.env.GITHUB_REPOSITORY?.split('/')[1] ?? 'Stilllight';

export default defineConfig({
  output: 'static',
  site: 'https://iamsushant.dev',
  base: onGitHubPages ? `/${repo}/` : '/photos/',
  outDir: onGitHubPages ? './dist' : './site/photos',
  // The build reads the 1600px originals from R2 and writes right-sized WebP files (src/lib/photos.ts).
  // The stylesheet is ~3 KB: inline it so it doesn't block the first paint (the portfolio does the same).
  build: { inlineStylesheets: 'always' },
  image: {
    domains: ['pub-a92fe7c6ece0458c914ad88d5101a063.r2.dev'],
  },
  // The same type as iamsushant.dev: Charter (a system font) for text, and D-DIN for labels and the sign,
  // loaded with @font-face from src/assets/fonts (see gallery.css).
});
