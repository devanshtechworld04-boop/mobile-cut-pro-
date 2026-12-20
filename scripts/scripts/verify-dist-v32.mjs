import fs from 'node:fs';
import path from 'node:path';

function findFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) findFiles(p, out);
    else if (/\.(js|html|css)$/i.test(e.name)) out.push(p);
  }
  return out;
}

const targets = ['dist', 'www', 'android/app/src/main/assets/public'];
for (const t of targets) {
  const files = findFiles(t);
  let hits = 0;
  for (const f of files) {
    const txt = fs.readFileSync(f, 'utf8');
    if (txt.includes('1st Free') || txt.includes('AD Every Use') || txt.includes('__MCP_V32_HOOK__')) {
      hits++;
    }
  }
  console.log(`[verify-v32] ${t}: files=${files.length}, matched=${hits}`);
}
