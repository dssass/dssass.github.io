export const SITE = 'https://www.dssass.com';
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const clip = (s, n) => [...s].length > n ? [...s].slice(0, n - 1).join('') + '…' : s;
export const json = o => JSON.stringify(o).replace(/</g, '\\u003c');

/** <head> 裡搜尋和分享要用的部分 */
export const head = ({ title, desc, path, img, alt, color, crumbs, extra = [] }) => `<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${path}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="dssass.com">
<meta property="og:locale" content="zh_TW">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}${path}">
<meta property="og:image" content="${/^https:/.test(img) ? img : SITE + img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(alt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="${color}">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<script type="application/ld+json">${json({ '@context': 'https://schema.org', '@graph': [
  { '@type': 'BreadcrumbList', itemListElement: crumbs.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + p })) }, ...extra] })}</script>`;

/** 分享和複製：能叫出手機的分享選單就用，不行就複製，再不行就把文字選起來 */
export const CLIENT = `const put = async t => {
  try { await navigator.clipboard.writeText(t); return true; } catch {}
  const a = document.createElement('textarea'); a.value = t; a.readOnly = true; a.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px';
  document.body.append(a); a.select(); a.setSelectionRange(0, t.length); let ok = false; try { ok = document.execCommand('copy'); } catch {} a.remove(); return ok;
};
const say = t => { document.getElementById('msg').textContent = t; };
document.getElementById('share').addEventListener('click', async e => {
  const url = document.querySelector('link[rel=canonical]').href, title = e.currentTarget.dataset.name;
  if (navigator.share && matchMedia('(pointer:coarse)').matches) {
    try { await navigator.share({ title, text: title, url }); return; } catch (x) { if (x.name === 'AbortError') return; }
  }
  say(await put(url) ? '連結複製好了。' : url);
});`;
