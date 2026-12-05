// tools/deploy.mjs: build the site from the current R2 manifest and deploy it to Cloudflare.
// The watcher runs this after an upload, because the gallery is rendered at build time.
// `wrangler deploy` ships whatever is checked out, so refuse anything but a clean main.
import { execFileSync } from "child_process";

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const branch = git("rev-parse", "--abbrev-ref", "HEAD");
if (branch !== "main") {
  console.error(`Not deploying from "${branch}": check out main first.`);
  process.exit(1);
}
if (git("status", "--porcelain", "--untracked-files=no")) {
  console.error("Not deploying: main has uncommitted changes.");
  process.exit(1);
}

const run = (cmd, args) => execFileSync(cmd, args, { stdio: "inherit" });
run("npx", ["astro", "build"]);
run("node", ["tools/cloudflare-assets.mjs"]);
run("npx", ["wrangler", "deploy"]);
