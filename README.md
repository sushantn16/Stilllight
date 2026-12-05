# 📸 Photo Gallery Automation

![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)
![Tech Stack](https://img.shields.io/badge/tech-Astro%20%7C%20Node.js%20%7C%20Cloudflare%20R2-orange.svg)

> A minimal, automated pipeline that transforms your local photo folder into a live, auto-updating web gallery.

## ✨ Features

- 🚀 **Instant Publishing**: Drop a photo → it appears live on your site
- 💸 **Cost Effective**: Powered by Cloudflare R2 with free egress and cheap storage
- 🔒 **Privacy First**: Automatically strips GPS data while preserving useful metadata
- ⚡ **High Performance**: The grid is in the HTML, with AVIF/WebP sized to each screen and no layout shift
- 🛠️ **Low Maintenance**: The watcher uploads and redeploys the site on its own

## 🏗️ Architecture Overview

```mermaid
graph TD
    A[📁 Local Photo Drop] --> B[👁️ Watcher Script]
    B --> C[🔄 Resize & Optimize]
    B --> D[📋 Extract EXIF]
    C --> E[☁️ Cloudflare R2]
    D --> E
    E --> F[📄 manifest.json]
    F --> G[🌐 Astro build: resize, render grid]
    G --> H[🖼️ Live Gallery]
    
    style A fill:#e1f5fe
    style E fill:#f3e5f5
    style G fill:#e8f5e8
    style H fill:#fff3e0
```

## 🔧 Components

| Component | Purpose | Technology |
|-----------|---------|------------|
| 📁 **Local Folder** | Photo drop zone for new camera photos | File system watcher |
| 👁️ **Watcher Script** | Detects, resizes, and processes new photos | Node.js |
| ☁️ **Cloudflare R2** | Stores optimized photos and metadata | Object storage + CDN |
| 🌐 **Astro Frontend** | Static site displaying the live gallery | Astro.js |

## 🔄 Workflow

```bash
1. 📷 Drop photo in local folder
2. 🔍 Watcher detects new file
3. 🎨 Auto-resize (480px thumb + 1600px full)
4. 📊 Extract EXIF metadata (GPS stripped)
5. ⬆️ Upload to Cloudflare R2
6. 📝 Update manifest.json
7. 🏗️ Rebuild and deploy the site (npm run deploy, from main)
8. 🌍 Photo appears live on website
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- Cloudflare account
- Astro CLI

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/photo-gallery-automation.git
cd photo-gallery-automation

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your Cloudflare R2 credentials

# Start the watcher
npm run watch

# Deploy the Astro site
npm run deploy
```

## 🔒 Privacy & Performance

### Privacy Features
- ✅ **GPS Stripped**: Location data automatically removed
- ✅ **Metadata Preserved**: Camera, lens, and date information kept
- ✅ **Local Originals**: Source files never leave your machine

### Performance Optimizations
- 🏗️ **Rendered at build time**: `src/lib/photos.ts` reads the R2 manifest during `astro build` and renders every
  card into the HTML, so the first photo is found without waiting for JavaScript
- 📦 **Right-sized files**: AVIF with a WebP fallback at 400/600/800px for the grid (capped at 2× density),
  plus a 1600px WebP for the lightbox, all served from iamsushant.dev with a one-year immutable cache
- 📐 **No layout shift**: every `<img>` carries its width and height, so the page doesn't move as photos load
- 🚫 **No JavaScript**: the lightbox is one panel per photo, shown with CSS `:target`. Every photo has its own link
  (`/photos/#photo-12`), Back steps through the photos you opened, and the CSP sets `script-src 'none'`.
  Close with ✕, by clicking outside, or with Back (there's no Esc without a script). No analytics beacon either.
- ✍️ **Alt text**: written per photo in `src/data/photos.json`; a new photo without an entry gets
  "Photograph by Sushant Nandwani, taken <date>" until one is added

### Publishing a new photo
The gallery is built from the manifest, so a new photo is live after a deploy. `npm run watch:images` does
it for you: it resizes and uploads, then runs `npm run deploy` (which only runs from a clean `main`).
Run `npx wrangler login` once on the machine with the originals. Set `STILLLIGHT_DEPLOY=0` to only upload.
A push to `main` also rebuilds through Workers Builds.

## 📊 Cost Breakdown

| Resource | Usage | Monthly Cost |
|----------|-------|--------------|
| Storage (250MB) | Photos + metadata | ~$0.01 |
| Egress | Unlimited | $0.00 |
| API Requests | Low volume | Free tier |
| **Total** | | **< $0.05/month** |


## 📚 Documentation

- 📖 [**Architecture Guide**](docs/architecture.md) - Detailed technical documentation

---

<div align="center">
  <p>Made with ❤️ for photographers who love automation</p>
  <p>
    <a href="#-photo-gallery-automation">⬆️ Back to top</a>
  </p>
</div>
