const fs = require('fs');
const path = require('path');

const CANDIDATES = [
  'GOOGLE_SERVICES_JSON',
  'GOOGLE_SERVICES_JSON1',
  'GOOGLE_SERVICES_JSON_NEW',
];

let src, used;
for (const name of CANDIDATES) {
  const p = process.env[name];
  if (p && fs.existsSync(p)) { src = p; used = name; break; }
}

if (!src) {
  console.error('❌ google-services.json secret not found. Tried:', CANDIDATES.join(', '));
  process.exit(1);
}

const dest = path.join(process.cwd(), 'google-services.json');
fs.copyFileSync(src, dest);
console.log(`✅ Copied from ${used} → ${dest}`);