const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const read = p => fs.readFileSync(path.join(root, p), "utf8");
const required = ["index.html", "app.js", "service-worker.js", "manifest.webmanifest", "icon.svg", "worker/index.js", "wrangler.toml", "scripts/build-www.js"];
for (const file of required) if (!fs.existsSync(path.join(root, file))) throw new Error("Missing required file: " + file);
const manifest = JSON.parse(read("manifest.webmanifest"));
for (const icon of manifest.icons || []) if (!fs.existsSync(path.join(root, icon.src))) throw new Error("Manifest icon is missing: " + icon.src);
const sw = read("service-worker.js");
const filesMatch = sw.match(/const FILES=\[(.*?)\];/s);
if (!filesMatch) throw new Error("Could not find service-worker precache list");
for (const match of filesMatch[1].matchAll(/['"]\.\/(.*?)['"]/g)) {
  const file = match[1];
  if (file && file !== "" && !fs.existsSync(path.join(root, file))) throw new Error("Service-worker precache asset is missing: " + file);
}
const app = read("app.js");
for (const token of ["gtn15_worker", "X-App-Token", "fetch(base"]) if (!app.includes(token)) throw new Error("Frontend Worker integration check failed: " + token);
const worker = read("worker/index.js");
for (const token of ["GEMINI_API_KEY", "/health", "X-App-Token", "ALLOWED_ORIGINS"]) if (!worker.includes(token)) throw new Error("Worker configuration check failed: " + token);
console.log("Release checks passed: required assets, PWA icon/precache paths, and Worker protocol markers.");
