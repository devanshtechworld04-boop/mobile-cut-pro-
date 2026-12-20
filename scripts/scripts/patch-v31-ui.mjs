import fs from 'node:fs';
import path from 'node:path';

function walkJs(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walkJs(p, out);
    else if (entry.name.endsWith('.js')) out.push(p);
  }
  return out;
}

const files = walkJs('src');
let patched = 0;

for (const file of files) {
  let src = fs.readFileSync(file, 'utf8');
  const before = src;

  // 1. UI labels: 5 Free per preset sheet, 3 Free per language fonts
  src = src
    .replace(/1st Free,\s*AD Every Use/g, '5 Free • Ad Unlock')
    .replace(/AD Every Use/g, 'Ad Unlock')
    .replace(/TEXT COLOR \(1ST FREE • OTHERS AD\)/g, 'TEXT COLOR (3 FREE • OTHERS AD)')
    .replace(/BG BOX \(1ST NONE FREE • OTHERS AD\)/g, 'BG BOX (2 FREE • OTHERS AD)');

  // 2. Relax aggressive per-use ad gate on free indices (0..4 for assets, 0..2 for fonts)
  src = src.replace(
    /function\s+isFontFreeForLang\s*\([^)]*\)\s*\{[\s\S]*?\n\}/g,
    `function isFontFreeForLang(fontObj, langIndex = 0) {
      if (typeof langIndex === 'number' && langIndex < 3) return true;
      return Boolean(fontObj && (fontObj.free || fontObj.isFree));
    }`
  );

  // 3. Ensure export stays free (only watermark toggle can ask for ad)
  src = src.replace(
    /exportFree\s*:\s*false/g,
    'exportFree: true'
  );

  // 4. Hook v32_assets_1100.js import if app.js exists and lacks it
  if (path.basename(file) === 'app.js' && !src.includes('v32_assets_1100.js')) {
    src =
      `import { FX_500, TRANSITIONS_300, FILTERS_300, ASSETS_1100 } from './data/v32_assets_1100.js';\n` +
      src;
  }

  if (src !== before) {
    fs.writeFileSync(file, src, 'utf8');
    patched++;
  }
}

console.log(`[patch-v31-ui] Updated ${patched} files in src/ (5 Free assets, 3 Free fonts/lang, Export Free).`);
