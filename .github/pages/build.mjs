// 上線時自動產生「每一項一頁」：每罐複製文、每家台南店，加上清單頁、分享預覽圖和 sitemap。
//   node .github/pages/build.mjs <輸出資料夾> [快取資料夾]
// 資料只有一份，就是網站原本在用的那份，所以加了新的罐子或店家，下次上線就會多出它的頁面。
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { cans } from './cans.mjs';
import { food } from './food.mjs';
import { shoot } from './shot.mjs';
import { SITE } from './util.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const out = resolve(process.argv[2] || join(tmpdir(), 'pages-out')), cache = resolve(process.argv[3] || join(tmpdir(), 'pages-cache'));
const pages = [...cans(root), ...food(root)];

const used = new Set();
for (const p of pages) {
  if (used.has(p.path)) throw new Error('兩頁用了同一個網址：' + p.path);
  if (existsSync(join(root, p.file))) throw new Error('這個檔案已經存在，不能蓋掉：' + p.file);
  used.add(p.path);
}

const withImg = pages.filter(p => p.img);
let made = 0, kept = 0;
const keep = new Set();
for (const fonts of new Set(withImg.map(p => p.img.fonts))) {
  const jobs = withImg.filter(p => p.img.fonts === fonts).map(p => ({ css: p.img.css, html: p.img.html, out: join(out, p.img.file) }));
  let r = await shoot(jobs, fonts, cache);
  if (r.error) { console.log('預覽圖再試一次：' + r.error.message); const again = await shoot(jobs, fonts, cache); r = { made: r.made + again.made, kept: again.kept - r.made, error: again.error }; }
  made += r.made; kept += r.kept;
  for (const j of jobs) keep.add(j.file);
  // 圖拍不成不擋上線：那幾頁先用共用的預覽圖，下次上線再補
  if (r.error) console.log(`::warning::有些分享預覽圖沒有產生，先用共用的圖：${r.error.message}`);
}

// 快取只留這次用到的圖，才不會越存越大
for (const f of readdirSync(cache)) if (!keep.has(join(cache, f))) rmSync(join(cache, f));

for (const p of pages) {
  const own = p.img && existsSync(join(out, p.img.file)), file = join(out, p.file);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, p.html(own ? '/' + p.img.file : p.fallback));
}

const map = readFileSync(join(root, 'sitemap.xml'), 'utf8');
if (!map.includes('</urlset>')) throw new Error('sitemap.xml 沒有 </urlset>');
writeFileSync(join(out, 'sitemap.xml'), map.replace('</urlset>', pages.map(p => `  <url><loc>${SITE}${p.path}</loc></url>\n`).join('') + '</urlset>'));
console.log(`產生 ${pages.length} 頁；預覽圖新拍 ${made} 張，沿用 ${kept} 張。`);
