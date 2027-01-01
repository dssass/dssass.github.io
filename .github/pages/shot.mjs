// 用系統裡的 Chrome 把一段 HTML 拍成 1200×630 的 JPG。不需要安裝任何套件。
// 拍過的圖依內容存在 cache，內容沒變就直接拿來用。
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

const CHROMES = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
const findChrome = () => CHROMES.find(p => p && existsSync(p));

function launch(bin) {
  const dir = mkdtempSync(join(tmpdir(), 'shot-'));
  const proc = spawn(bin, ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
    '--remote-debugging-pipe', `--user-data-dir=${dir}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  const wait = new Map();
  let id = 0, buf = '', dead = null;
  const fail = e => { dead ||= e; for (const w of wait.values()) w.reject(dead); wait.clear(); };
  proc.on('error', fail);
  proc.on('exit', c => fail(new Error(`Chrome 結束了（${c}）`)));
  proc.stdio[3].on('error', fail);
  proc.stdio[4].setEncoding('utf8').on('data', d => {
    buf += d;
    for (let i; (i = buf.indexOf('\0')) >= 0; buf = buf.slice(i + 1)) {
      const m = JSON.parse(buf.slice(0, i)), w = wait.get(m.id);
      if (!w) continue;
      wait.delete(m.id);
      m.error ? w.reject(new Error(m.error.message)) : w.resolve(m.result);
    }
  });
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    if (dead) return reject(dead);
    const n = ++id, t = setTimeout(() => { wait.delete(n); reject(new Error(method + ' 等太久')); }, 60000);
    wait.set(n, { resolve: r => { clearTimeout(t); resolve(r); }, reject: e => { clearTimeout(t); reject(e); } });
    proc.stdio[3].write(JSON.stringify({ id: n, method, params, sessionId }) + '\0');
  });
  const close = async () => {
    const gone = new Promise(r => proc.exitCode === null ? proc.once('exit', r) : r());
    // 先請它自己關，不行再強制結束；暫存資料夾清不掉也沒關係，不能因此擋住上線
    await Promise.race([send('Browser.close').catch(() => {}).then(() => gone), new Promise(r => setTimeout(r, 3000))]);
    proc.kill('SIGKILL'); await gone;
    try { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch {}
  };
  return { send, close };
}

// 在頁面裡執行：換內容、等字型、把標了 data-fit 的字縮到放得下
async function show(html) {
  document.body.innerHTML = html;
  const faces = [['900', 'Noto Sans TC'], ['700', 'Noto Sans TC'], ['900', 'Chiron GoRound TC']];
  for (const [w, f] of faces) {
    const text = [...document.querySelectorAll('body *')].filter(e => { const s = getComputedStyle(e); return s.fontWeight === w && s.fontFamily.includes(f); }).map(e => e.textContent).join('');
    if (text && !(await document.fonts.load(`${w} 40px "${f}"`, text)).length) throw new Error('字型沒有下載成功：' + f);
  }
  await document.fonts.ready;
  for (const e of document.querySelectorAll('[data-fit]')) {
    const [min, max, h] = e.dataset.fit.split(',').map(Number);
    let s = max;
    do e.style.fontSize = s + 'px'; while ((e.scrollHeight > h || e.scrollWidth > e.clientWidth) && (s -= 2) >= min);
  }
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
}

/** jobs: [{ css, html, out }]。回傳 { made, kept, error }；拍不成的圖不會寫檔，由呼叫的人決定怎麼辦。 */
export async function shoot(jobs, fonts, cacheDir) {
  mkdirSync(cacheDir, { recursive: true });
  const todo = [];
  let kept = 0, made = 0, error = null, chrome = null;
  const save = (job, data) => { mkdirSync(dirname(job.out), { recursive: true }); writeFileSync(job.out, data); };
  for (const job of jobs) {
    job.file = join(cacheDir, createHash('sha1').update(show + fonts + job.css + job.html).digest('hex') + '.jpg');
    if (existsSync(job.file)) { save(job, readFileSync(job.file)); kept++; } else todo.push(job);
  }
  if (!todo.length) return { made, kept, error };
  try {
    const bin = findChrome();
    if (!bin) throw new Error('找不到 Chrome，可以用 CHROME_PATH 指定');
    chrome = launch(bin);
    const { targetId } = await chrome.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await chrome.send('Target.attachToTarget', { targetId, flatten: true });
    const page = (m, p) => chrome.send(m, p, sessionId);
    const run = async expression => {
      const r = await page('Runtime.evaluate', { expression, awaitPromise: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    };
    await page('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
    let css = null;
    for (const job of todo) {
      if (job.css !== css) {
        css = job.css;
        await run(`new Promise((ok, no) => { document.head.innerHTML = ''; document.body.innerHTML = '';
          const l = document.createElement('link'), s = document.createElement('style'); l.rel = 'stylesheet'; l.href = ${JSON.stringify(fonts)};
          s.textContent = ${JSON.stringify(css)}; l.onload = ok; l.onerror = () => no(new Error('連不到字型')); document.head.append(l, s); })`);
      }
      await run(`(${show})(${JSON.stringify(job.html)})`);
      const { data } = await page('Page.captureScreenshot', { format: 'jpeg', quality: 86 });
      const jpg = Buffer.from(data, 'base64');
      writeFileSync(job.file + '.tmp', jpg); renameSync(job.file + '.tmp', job.file);
      save(job, jpg); made++;
    }
  } catch (e) { error = e; }
  await chrome?.close();
  return { made, kept, error };
}
