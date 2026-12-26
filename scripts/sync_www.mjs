import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const www = path.join(root, "www");

fs.rmSync(www, { recursive: true, force: true });
fs.mkdirSync(www, { recursive: true });

for (const item of ["index.html", "manifest.webmanifest", "sw.js", "assets", "src"]) {
  const srcPath = path.join(root, item);
  const dstPath = path.join(www, item);
  fs.cpSync(srcPath, dstPath, { recursive: true });
}

console.log("Synced web app into www/ for Capacitor Android build.");
