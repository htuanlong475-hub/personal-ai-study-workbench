#!/usr/bin/env node
/* Minimal CDP driver: open a page in a real (headed) Chrome and pull out
 * whatever the page's JS eventually put in the DOM.
 *
 *   node dy_cdp.js <url> [--wait 15000] [--expr "<js>"] [--json]
 *
 * Prints JSON: { url, title, html, eval, videos: [ ... ] }
 *
 * Node 20 needs:  node --experimental-websocket dy_cdp.js ...
 */
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const net = require('net');
const path = require('path');

const CHROME_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
];

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const p = srv.address().port;
      srv.close(() => resolve(p));
    });
  });
}

async function waitFor(fn, timeoutMs, stepMs = 250) {
  const t0 = Date.now();
  let lastErr;
  while (Date.now() - t0 < timeoutMs) {
    try { const v = await fn(); if (v) return v; } catch (e) { lastErr = e; }
    await sleep(stepMs);
  }
  throw lastErr || new Error('timeout');
}

class CDP {
  constructor(ws) { this.ws = ws; this.id = 0; this.pending = new Map(); this.events = []; }
  static async connect(wsUrl) {
    const ws = new WebSocket(wsUrl);
    await new Promise((res, rej) => {
      ws.addEventListener('open', res, { once: true });
      ws.addEventListener('error', rej, { once: true });
    });
    const c = new CDP(ws);
    ws.addEventListener('message', ev => {
      const msg = JSON.parse(ev.data);
      if (msg.id && c.pending.has(msg.id)) {
        const { resolve, reject } = c.pending.get(msg.id);
        c.pending.delete(msg.id);
        msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
      } else if (msg.method) {
        c.events.push(msg);
        if (c.events.length > 5000) c.events.shift();
      }
    });
    return c;
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
      setTimeout(() => {
        if (this.pending.has(id)) { this.pending.delete(id); reject(new Error('CDP timeout: ' + method)); }
      }, 60000);
    });
  }
  async eval(expression, awaitPromise = false) {
    const r = await this.send('Runtime.evaluate', {
      expression, returnByValue: true, awaitPromise, userGesture: true,
    });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + ' ' + (r.exceptionDetails.exception?.description || ''));
    return r.result.value;
  }
  close() { try { this.ws.close(); } catch {} }
}

const VIDEO_PROBE = `(() => {
  const out = { title: document.title, url: location.href, videos: [], nodes: 0 };
  out.nodes = document.querySelectorAll('*').length;
  const h1 = [...document.querySelectorAll('h1')].map(e => e.innerText.trim()).filter(Boolean);
  const og = document.querySelector('meta[property="og:title"]');
  const desc = document.querySelector('meta[name="description"]');
  out.meta = {
    h1: h1[0] || null,
    ogTitle: og ? og.content : null,
    description: desc ? desc.content : null,
  };
  for (const v of document.querySelectorAll('video')) {
    const s = v.currentSrc || v.src || '';
    out.videos.push({
      src: s, duration: v.duration || null,
      w: v.videoWidth || null, h: v.videoHeight || null,
      paused: v.paused, readyState: v.readyState,
    });
  }
  out.bodyText = (document.body?.innerText || '').slice(0, 600);
  return out;
})()`;

async function main() {
  const argv = process.argv.slice(2);
  const url = argv[0];
  const getArg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
  const waitMs = parseInt(getArg('--wait', '20000'), 10);
  const expr = getArg('--expr', null);
  // How long to keep the browser open after the DOM looks ready (lets lazy media load).
  const settleMs = parseInt(getArg('--settle', '2500'), 10);

  if (!url) { console.error('usage: dy_cdp.js <url> [--wait ms] [--expr js]'); process.exit(2); }

  const chrome = CHROME_CANDIDATES.find(p => fs.existsSync(p));
  if (!chrome) { console.error('no chrome/edge found'); process.exit(3); }

  const profile = getArg('--profile', null) || fs.mkdtempSync(path.join(os.tmpdir(), 'dycdp-'));
  const keepProfile = !!getArg('--profile', null);
  const port = await freePort();
  const args = [
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check',
    '--disable-features=Translate,MediaRouter',
    '--autoplay-policy=no-user-gesture-required',
    `--window-size=${getArg('--window-size', '1280,900')}`,
    '--window-position=-32000,-32000',   // keep it off the user's screen
    '--mute-audio',
    '--no-startup-window',
  ];
  const proc = spawn(chrome, args, { detached: false, stdio: 'ignore' });
  let browserWs = null;

  const cleanup = () => {
    try { proc.kill(); } catch {}
    if (!keepProfile) setTimeout(() => { try { fs.rmSync(profile, { recursive: true, force: true }); } catch {} }, 500);
  };
  const bail = (code, msg) => { if (msg) console.error(msg); cleanup(); process.exit(code); };

  try {
    const version = await waitFor(async () => {
      const r = await fetch(`http://127.0.0.1:${port}/json/version`);
      return r.ok ? r.json() : null;
    }, 20000);
    browserWs = version.webSocketDebuggerUrl;

    const browser = await CDP.connect(browserWs);
    // A real tab in a real window: headless gets CAPTCHA-walled by douyin.
    const { targetId } = await browser.send('Target.createTarget', { url: 'about:blank' });
    const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const target = list.find(t => t.id === targetId);
    const page = await CDP.connect(target.webSocketDebuggerUrl);
    browser.close();

    await page.send('Page.enable');
    await page.send('Runtime.enable');
    await page.send('Network.enable');

    /* 抖音的 sessionid 是会话 cookie，跨进程就没了。dy_session.js login 会把整套
     * cookie 导出成 JSON，这里注回去 —— 否则播放页会被当成游客重定向回精选页。 */
    const cookieFile = getArg('--cookies', 'D:\\agent\\video-cache\\.dy-cookies.json');
    if (cookieFile && fs.existsSync(cookieFile)) {
      try {
        const jar = JSON.parse(fs.readFileSync(cookieFile, 'utf8'));
        let n = 0;
        for (const c of (jar.cookies || [])) {
          if (!c || !c.name || typeof c.value !== 'string') continue;
          const o = { name: c.name, value: c.value, domain: c.domain || '.douyin.com', path: c.path || '/' };
          if (typeof c.secure === 'boolean') o.secure = c.secure;
          if (typeof c.httpOnly === 'boolean') o.httpOnly = c.httpOnly;
          if (c.sameSite === 'Strict' || c.sameSite === 'Lax' || c.sameSite === 'None') o.sameSite = c.sameSite;
          if (typeof c.expires === 'number' && c.expires > 0) o.expires = c.expires;
          try { await page.send('Network.setCookie', o); n++; } catch (e) {}
        }
        if (n) console.error(`[dy_cdp] 注入 ${n} 条 cookie`);
      } catch (e) { console.error('[dy_cdp] cookie 注入失败: ' + e.message); }
    }

    await page.send('Page.navigate', { url });

    // Poll until the page has a <video> with a usable source (or we run out of time).
    let probe = null;
    const deadline = Date.now() + waitMs;
    while (Date.now() < deadline) {
      try {
        probe = await page.eval(VIDEO_PROBE);
        if (probe && probe.videos.some(v => v.src && !v.src.startsWith('blob:'))) break;
        if (probe && probe.videos.some(v => v.duration)) break;
      } catch {}
      await sleep(500);
    }
    await sleep(settleMs);
    try { probe = await page.eval(VIDEO_PROBE); } catch {}

    // Network-level fallback: the real media URL lives in the request log even
    // when the DOM only holds a blob:/ or MSE source.
    // Dedupe by the path part: the CDN re-signs the same asset for each Range
    // request, so the query string differs while the media itself is identical.
    const seen = new Set();
    const media = page.events
      .filter(e => e.method === 'Network.responseReceived')
      .map(e => e.params.response)
      .filter(r => /douyinvod|\.mp4|video\/mp4|bytevc|aweme\/v1\/play/i.test(r.url || ''))
      .filter(r => {
        const key = (r.url || '').split('?')[0];
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .map(r => {
        const u = new URL(r.url);
        return {
          url: r.url,
          mime: r.mimeType,
          status: r.status,
          br: u.searchParams.get('br'),
          isAudio: /media-audio|mp4a/i.test(r.url),
          isVideo: /media-video|video\/mp4/i.test(r.url) && !/media-audio|mp4a/i.test(r.url),
        };
      });

    let custom = null;
    if (expr) {
      try { custom = await page.eval(expr, true); } catch (e) { custom = { error: String(e) }; }
    }

    const out = { ok: true, ...probe, media, eval: custom };
    console.log(JSON.stringify(out));
    page.close();
    bail(0);
  } catch (e) {
    bail(1, 'ERROR: ' + (e && e.stack || e));
  }
}

main();