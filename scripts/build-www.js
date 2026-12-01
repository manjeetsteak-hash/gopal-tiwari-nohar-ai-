const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const out = path.join(root, "www");
const files = [
  "index.html",
  "app.js",
  "menu.js",
  "service-worker.js",
  "manifest.webmanifest",
  "icon.svg",
  "icon-192.png",
  "icon-512.png",
  "icon-maskable-512.png",
  "forex-data.js",
  "share-market-data.js",
  "tools-data.js",
  "chart-academy.js",
  "inapp-pro-chart.js",
  "daily-hub.js"
];
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
for (const file of files) {
  const src = path.join(root, file);
  if (!fs.existsSync(src)) throw new Error("Required web asset is missing: " + file);
  fs.copyFileSync(src, path.join(out, file));
}
console.log("Built web app into www/ (" + files.length + " files).");
