// node tools/from_site.js [site-levels.json]  ->  levels.js using the site's own letters, words and boards, in site order
const fs = require('fs');
const src = process.argv[2] || __dirname + '/site-levels.json';
const site = JSON.parse(fs.readFileSync(src, 'utf8'));
const old = fs.existsSync(__dirname + '/../levels.js') && fs.readFileSync(__dirname + '/../levels.js', 'utf8').match(/new Set\("([^"]*)"/);
const words = fs.readFileSync(__dirname + '/words.txt', 'utf8').split('\n');
const ok = (w) => /^[a-z]{3,7}$/.test(w);

// positions are written base-36 (boards reach 16 wide)
// every horizontal/vertical run of 2+ letters on the board is a word: {w, r, c, d} (d=1 down)
const runs = (rows) => {
  const g = rows.map((r) => r.split(',')), out = [], H = g.length, Wd = g[0].length, at = (r, c) => (g[r]?.[c] && g[r][c] !== '·' ? g[r][c] : '');
  for (let r = 0; r < H; r++) for (let c = 0; c < Wd; c++) for (const d of [0, 1]) {
    if (!at(r, c) || at(r - d, c - (1 - d))) continue;
    let w = '', i = 0; while (at(r + d * i, c + (1 - d) * i)) w += at(r + d * i, c + (1 - d) * i), i++;
    if (w.length > 1) out.push({ w: w.toLowerCase(), r, c, d });
  }
  return out;
};
const levels = [], extra = new Set(), skipped = [];
for (const lv of site) {
  const p = lv.board && runs(lv.board), want = lv.words.map((w) => w.toLowerCase()).sort().join();
  if (!p || p.map((x) => x.w).sort().join() !== want || !p.every((x) => ok(x.w)) || lv.letters.length > 7) { skipped.push(lv.n); continue; }
  levels.push(lv.letters.toLowerCase() + ':' + p.map((x) => x.w + x.r.toString(36) + x.c.toString(36) + x.d).join(','));
  [...lv.words, ...lv.bonus].map((w) => w.toLowerCase()).filter(ok).forEach((w) => extra.add(w));
}
const dict = [...new Set([...(old ? old[1].split(' ') : []), ...words.filter(ok), ...extra])];
fs.writeFileSync(__dirname + '/../levels.js', 'const LEVELS=' + JSON.stringify(levels) + ';\nconst DICT=new Set("' + dict.join(' ') + '".split(" "));');
console.log(levels.length + ' levels,', dict.length + ' dict words,', skipped.length + ' skipped', skipped.slice(0, 20));
