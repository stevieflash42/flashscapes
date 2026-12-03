// node tools/scrape_words.js [words.txt] [site-levels.json]  ->  every answer + bonus word (sorted, one per line) and each level (letters, words, bonus, board) from wordscapes.yourdictionary.com
const fs = require('fs');
const BASE = 'https://wordscapes.yourdictionary.com';
const OUT = process.argv[2] || 'words.txt';
const LEVELS_OUT = process.argv[3] || 'site-levels.json'; // one level per line: {n, letters, words, bonus, board}
const CONCURRENCY = 8;

const get = async (path) => {
  for (let i = 0; i < 4; i++) {
    try { const r = await fetch(BASE + path); if (r.ok) return r.text(); } catch (e) { /* retry */ }
    await new Promise((r) => setTimeout(r, 1000 * (i + 1)));
  }
  throw new Error('failed: ' + path);
};
const links = (html, re) => [...new Set([...html.matchAll(re)].map((m) => m[1]))];
const pool = async (items, fn) => {
  let i = 0, done = 0;
  await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
    while (i < items.length) { const it = items[i++]; await fn(it); if (++done % 200 === 0) console.log(done + '/' + items.length); }
  }));
};

(async () => {
  const worlds = links(await get('/'), /href="(\/answers\/[^"/]+\/)"/g);
  const levels = new Set();
  await pool(worlds, async (w) => links(await get(w), /href="(\/answers\/[^"/]+\/[^"/]+\/\d+\/)"/g).forEach((l) => levels.add(l)));
  console.log(worlds.length + ' worlds, ' + levels.size + ' levels');

  const words = new Set(), out = [];
  await pool([...levels], async (l) => {
    const m = (await get(l)).match(/ssr_cache\["[^"]+"\]=JSON\.parse\("(.*?)"\);/);
    if (!m) return console.warn('no data: ' + l);
    const d = JSON.parse(JSON.parse('"' + m[1] + '"')).data.data._items;
    for (const w of [...d.words, ...d.bonus_words]) words.add(w.toLowerCase());
    out.push({ n: +l.match(/(\d+)\/$/)[1], letters: d.letters, words: d.words, bonus: d.bonus_words, board: d.board_display ? d.board.rows : null });
  });
  fs.writeFileSync(OUT, [...words].sort().join('\n') + '\n');
  out.sort((a, b) => a.n - b.n);
  fs.writeFileSync(LEVELS_OUT, '[\n' + out.map((o) => JSON.stringify(o)).join(',\n') + '\n]\n');
  console.log(words.size + ' words -> ' + OUT);
})();
