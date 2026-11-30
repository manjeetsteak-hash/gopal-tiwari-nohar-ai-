const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const out = path.join(root, "www");
const files = [
  "index.html",
  "api-config.js",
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
  "tools-data.js"
];
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
for (const file of files) {
  const src = path.join(root, file);
  if (!fs.existsSync(src)) throw new Error("Required web asset is missing: " + file);
  fs.copyFileSync(src, path.join(out, file));
}
fs.writeFileSync(path.join(out, 'api-config.js'), 'window.NOHAI_API_ORIGIN = ' + JSON.stringify(process.env.NOHAI_API_ORIGIN || '') + ';\\n');
console.log('Built web app into www/ (' + files.length + ' files).');
