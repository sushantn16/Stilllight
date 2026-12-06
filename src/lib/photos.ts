// Build-time photo data. The watcher still uploads originals and the manifest to R2, but the page no longer
// fetches the manifest in the browser: the build reads it, makes right-sized WebP files with Astro's image
// pipeline, and renders the grid into the HTML with real dimensions. That makes the first photo discoverable
// (faster LCP), lets the browser reserve each photo's box (no layout shift), keeps phones off the 1600px
// originals, and serves every image from iamsushant.dev.
import { getImage } from 'astro:assets';
import photoText from '../data/photos.json';

export const R2_PUBLIC_URL = 'https://pub-a92fe7c6ece0458c914ad88d5101a063.r2.dev';
const MANIFEST_URL = `${R2_PUBLIC_URL}/manifest.json`;

/** Grid widths, and how wide a card is at each breakpoint in gallery.css (columns, gutter and gap).
 * The widest card is about 360 CSS px (one column on a phone; 4 columns top out near 265px in the 76rem grid), so 800 covers 2x screens. Above 2x the extra pixels aren't
 * visible, and a 1200w file costs a 3x phone roughly twice the bytes. */
const GRID_WIDTHS = [400, 600, 800];
const GRID_WIDTH = 800;
export const GRID_SIZES =
  '(max-width: 480px) calc(100vw - 2.5rem), (max-width: 768px) 45vw, (max-width: 1200px) 30vw, min(22vw, 270px)';
const LARGE_WIDTH = 1600;

export interface Exif {
  Make?: string;
  Model?: string;
  LensModel?: string;
  ISO?: number;
  FNumber?: number;
  ExposureTime?: number;
  CreateDate?: string;
}

interface ManifestItem {
  id: string;
  full: string;
  exif?: Exif;
  width?: number;
  height?: number;
}

export interface Photo {
  id: string;
  /** The 1600px original in R2. Only the build reads it; the page uses the generated files. */
  source: string;
  alt: string;
  exif: Exif;
  width: number;
  height: number;
  grid: { src: string; srcset: string; avifSrcset: string };
  large: { src: string; width: number; height: number };
  /** ISO date the photo was taken, if the EXIF has one. */
  taken?: string;
}

const text = photoText as Record<string, { alt?: string }>;

export const takenDate = (exif: Exif): Date | undefined => {
  if (!exif.CreateDate) return undefined;
  const d = new Date(exif.CreateDate);
  return Number.isNaN(d.getTime()) ? undefined : d;
};

const dateLabel = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

function altFor(item: ManifestItem): string {
  const written = text[item.id]?.alt?.trim();
  if (written) return written;
  // A new upload without written alt text yet: say what it is rather than leaving the camera name.
  const d = takenDate(item.exif ?? {});
  return d ? `Photograph by Sushant Nandwani, taken ${dateLabel.format(d)}` : 'Photograph by Sushant Nandwani';
}

async function toPhoto(item: ManifestItem): Promise<Photo> {
  // With dimensions in the manifest, scale the height to the target width; without them, let Astro probe the file.
  const at = (width: number) =>
    item.width && item.height
      ? { width, height: Math.round((width * item.height) / item.width) }
      : { width, inferSize: true as const };
  const [avif, grid, large] = await Promise.all([
    // AVIF is about a quarter smaller than WebP at the same look; WebP is the fallback.
    getImage({ src: item.full, ...at(GRID_WIDTH), widths: GRID_WIDTHS, format: 'avif', quality: 50 }),
    getImage({ src: item.full, ...at(GRID_WIDTH), widths: GRID_WIDTHS, format: 'webp', quality: 70 }),
    getImage({ src: item.full, ...at(LARGE_WIDTH), format: 'webp', quality: 75 }),
  ]);
  const exif = item.exif ?? {};
  return {
    id: item.id,
    source: item.full,
    alt: altFor(item),
    exif,
    width: Number(grid.attributes.width),
    height: Number(grid.attributes.height),
    grid: { src: grid.src, srcset: grid.srcSet.attribute, avifSrcset: avif.srcSet.attribute },
    large: { src: large.src, width: Number(large.attributes.width), height: Number(large.attributes.height) },
    taken: takenDate(exif)?.toISOString(),
  };
}

/** Runs `fn` over `items` with at most `limit` in flight, keeping the order. */
async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

/** Every photo in the R2 manifest, in manifest order. Fails the build rather than deploying an empty gallery. */
export async function loadPhotos(): Promise<Photo[]> {
  const res = await fetch(MANIFEST_URL);
  if (!res.ok) throw new Error(`Could not fetch ${MANIFEST_URL}: HTTP ${res.status}`);
  const data = (await res.json()) as { items?: ManifestItem[] };
  if (!Array.isArray(data.items)) throw new Error(`${MANIFEST_URL} has no items array`);
  const items = data.items.filter((i) => i?.id && i?.full);
  return mapLimit(items, 8, toPhoto);
}

// Shared by the grid overlay and the lightbox.
export function formatExposure(value: number): string {
  if (value >= 1) return `${value}s`;
  return `1/${Math.round(1 / value)}s`;
}

export function overlayLines(p: Photo): string[] {
  const { Make, Model, FNumber, ExposureTime, ISO } = p.exif;
  const lines: string[] = [];
  const camera = [Make, Model].filter(Boolean).join(' ');
  if (camera) lines.push(camera);
  const settings = [
    FNumber && `f/${FNumber}`,
    ExposureTime && formatExposure(ExposureTime),
    ISO && `ISO ${ISO}`,
  ].filter(Boolean);
  if (settings.length) lines.push(settings.join(' · '));
  const d = takenDate(p.exif);
  if (d) lines.push(dateLabel.format(d));
  return lines;
}

/** The lightbox sidebar: camera, settings and date, rendered at build time. */
export function metaSections(p: Photo): { heading: string; rows: [string, string][] }[] {
  const { Make, Model, LensModel, ISO, FNumber, ExposureTime } = p.exif;
  const d = takenDate(p.exif);
  const sections: { heading: string; rows: [string, string][] }[] = [
    {
      heading: 'Camera',
      rows: [
        ['Camera', Make],
        ['Model', Model],
        ['Lens', LensModel],
      ].filter((r): r is [string, string] => Boolean(r[1])),
    },
    {
      heading: 'Settings',
      rows: [
        ['ISO', ISO && `ISO ${ISO}`],
        ['Aperture', FNumber && `f/${FNumber}`],
        ['Shutter', ExposureTime && formatExposure(ExposureTime)],
      ].filter((r): r is [string, string] => Boolean(r[1])),
    },
    { heading: 'Date', rows: d ? [['Taken', dateLabel.format(d)]] : [] },
  ];
  return sections.filter((s) => s.rows.length > 0);
}
