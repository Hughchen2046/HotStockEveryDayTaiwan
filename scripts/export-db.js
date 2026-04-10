import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const src = path.join(__dirname, '../server/db.json');
const dest = path.join(__dirname, '../public/db.json');

if (!fs.existsSync(src)) {
  console.error('❌ server/db.json not found. Run npm run prefetch first.');
  process.exit(1);
}

const stat = fs.statSync(src);
const sizeMB = (stat.size / 1024 / 1024).toFixed(1);
console.log(`📦 Copying server/db.json (${sizeMB} MB) → public/db.json`);
fs.copyFileSync(src, dest);
console.log('✅ Done. Ready for: npm run build');
