// Die Umgebung für die Tests der ganzen Seite: index.html im DOM-Ersatz, dazu Uhr, Zufall, Bild (WebGL), Ton,
// Netz und Live-Verbindung als Attrappen. Three.js selbst ist echt: Tiere schwimmen, Treffer werden gerechnet.
// Die Uhr läuft nur, wenn der Test sie stellt (`lauf`), darum sind die Läufe schnell und immer gleich.
import { registerHooks } from 'node:module';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Dokument, Ereignis, html, anmelden, abmelden, rufe } from './mini-dom.mjs';

export const WURZEL = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export const HOEHE = 979123;

// Die Importmap aus index.html, für Node
registerHooks({
  resolve(name, umfeld, weiter) {
    if (name === 'three') return weiter(pathToFileURL(join(WURZEL, 'vendor/three/build/three.module.js')).href, umfeld);
    if (name.startsWith('three/addons/')) return weiter(pathToFileURL(join(WURZEL, 'vendor/three/addons', name.slice(13))).href, umfeld);
    return weiter(name, umfeld);
  },
});

const echt = { setTimeout: globalThis.setTimeout, setImmediate: globalThis.setImmediate, Date: globalThis.Date };
const atmen = () => new Promise((r) => echt.setImmediate(r));

function setze(name, wert) { Object.defineProperty(globalThis, name, { value: wert, configurable: true, writable: true }); }

/* ---- Uhr ---- */
function uhr(start) {
  let jetzt = 0, nr = 1;
  const plan = new Map(), bilder = new Map();
  const melde = (f, ms, args, takt) => { plan.set(nr, { f: () => f(...args), wann: jetzt + Math.max(1, Number(ms) || 0), takt }); return nr++; };
  setze('setTimeout', (f, ms, ...a) => melde(f, ms, a, null));
  setze('setInterval', (f, ms, ...a) => melde(f, ms, a, Math.max(1, Number(ms) || 0)));
  setze('clearTimeout', (id) => { plan.delete(id); });
  setze('clearInterval', (id) => { plan.delete(id); });
  setze('requestAnimationFrame', (f) => { bilder.set(nr, f); return nr++; });
  setze('cancelAnimationFrame', (id) => { bilder.delete(id); });
  setze('Date', class extends echt.Date {
    constructor(...a) { if (a.length) super(...a); else super(start + jetzt); }
    static now() { return start + jetzt; }
  });
  performance.now = () => jetzt;
  return {
    get ms() { return jetzt; },
    /* ms vergehen, ein Bild alle `bild` ms */
    async lauf(ms, bild = 40) {
      const ende = jetzt + ms;
      while (jetzt < ende) {
        jetzt = Math.min(ende, jetzt + bild);
        for (const [id, p] of [...plan]) {
          if (p.wann > jetzt || !plan.has(id)) continue;
          if (p.takt) p.wann += p.takt; else plan.delete(id);
          p.f();
        }
        const jetztBilder = [...bilder.values()]; bilder.clear();
        for (const f of jetztBilder) f(jetzt);
        await atmen();
      }
      await atmen();
    },
  };
}

/* ---- Attrappen: ein Ding, das jede Eigenschaft und jeden Aufruf kennt (für WebGL, 2D und Ton) ---- */
function attrappe(fest = {}) {
  const werte = new Map();
  const ding = new Proxy(function () {}, {
    get(_, k) {
      if (Object.hasOwn(fest, k)) return fest[k];
      if (werte.has(k)) return werte.get(k);
      if (k === Symbol.toPrimitive) return () => 0;
      if (typeof k === 'symbol' || k === 'then') return undefined;
      const neu = attrappe(); werte.set(k, neu); return neu;
    },
    set(_, k, v) { werte.set(k, v); return true; },
    has() { return true; },
    apply() { return attrappe(); },
    construct() { return attrappe(); },
  });
  return ding;
}

class WebGL2RenderingContext {}
setze('WebGL2RenderingContext', WebGL2RenderingContext);   // daran erkennt Three.js WebGL 2
function webgl(leinwand) {
  let n = 1;
  const gl = Object.assign(new WebGL2RenderingContext(), { VENDOR: 7936, RENDERER: 7937, VERSION: 7938, SHADING_LANGUAGE_VERSION: 35724 });
  const text = { 7936: 'Test', 7937: 'Test', 7938: 'WebGL 2.0', 35724: 'WebGL GLSL ES 3.00' };
  const fest = {
    canvas: leinwand, drawingBufferWidth: 390, drawingBufferHeight: 844,
    getContextAttributes: () => ({ alpha: false, antialias: true }),
    getParameter: (p) => text[p] ?? (p === gl.SCISSOR_BOX || p === gl.VIEWPORT ? [0, 0, 390, 844] : 16384),
    getExtension: () => null, getSupportedExtensions: () => [], isContextLost: () => false,
    getShaderPrecisionFormat: () => ({ precision: 23, rangeMin: 127, rangeMax: 127 }),
    getShaderParameter: () => true, getShaderInfoLog: () => '', getProgramInfoLog: () => '',
    getProgramParameter: (_, p) => (p === gl.LINK_STATUS ? true : 0), getError: () => 0,
    checkFramebufferStatus: () => gl.FRAMEBUFFER_COMPLETE, getAttribLocation: () => 0, getUniformLocation: () => ({}), getUniformBlockIndex: () => 0,
  };
  return new Proxy(gl, {
    get(o, k) {
      if (Object.hasOwn(fest, k)) return fest[k];
      if (typeof k === 'symbol' || k === 'constructor') return o[k];
      if (/^[A-Z][A-Z0-9_]*$/.test(k)) return (o[k] ??= 100000 + n++);          // Konstanten: nur unterscheidbar müssen sie sein
      if (k.startsWith('create')) return () => ({});
      return () => undefined;
    },
    has: () => true,
  });
}

function flaeche(leinwand) {
  return attrappe({
    canvas: leinwand, measureText: (t) => ({ width: String(t).length * 10 }),
    getImageData: (x, y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
    createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
  });
}

/* ---- Ton ---- */
class TonKontext {
  constructor() { this.state = 'running'; this.sampleRate = 8000; this.destination = {}; TonKontext.letzter = this; this.knoten = []; return new Proxy(this, { get: (o, k) => (k in o ? o[k] : typeof k === 'string' && k.startsWith('create') ? () => { const a = attrappe(); o.knoten.push(k); return a; } : undefined), set: (o, k, v) => { o[k] = v; return true; } }); }
  get currentTime() { return performance.now() / 1000; }
  createBuffer(k, laenge) { const d = new Float32Array(laenge); return { getChannelData: () => d, length: laenge }; }
  resume() { this.state = 'running'; return Promise.resolve(); }
  suspend() { this.state = 'suspended'; return Promise.resolve(); }
  close() { this.state = 'closed'; return Promise.resolve(); }
}

/* ---- Live-Verbindung ---- */
export class Leitung {
  static CONNECTING = 0; static OPEN = 1; static CLOSING = 2; static CLOSED = 3;
  static alle = []; static tot = false;
  constructor(url) {
    this.url = url; this.readyState = 0; this.gesendet = []; Leitung.alle.push(this);
    if (Leitung.tot) setTimeout(() => { this.readyState = 3; this.onerror?.({}); this.onclose?.({}); }, 20);
    else setTimeout(() => { this.readyState = 1; this.onopen?.({}); }, 20);
  }
  static get jetzt() { return Leitung.alle.at(-1); }
  send(t) { this.gesendet.push(JSON.parse(t)); }
  close() { this.readyState = 3; }
  empfange(o) { this.onmessage?.({ data: JSON.stringify(o) }); }
  abbruch() { this.readyState = 3; this.onclose?.({}); }
}

/* ---- Netz: eigene Dateien aus dem Repo, die Bitcoin-Daten fest ---- */
const block = (h, zeit) => ({ id: '0'.repeat(20) + createHash('sha256').update(String(h)).digest('hex').slice(20), height: h, timestamp: Math.floor(zeit / 1000), tx_count: 3120, size: 1650000, extras: { totalFees: 2100000, avgFeeRate: 2.1, pool: { name: 'Testminer' } } });
function netz(aufrufe, antworten) {
  const antwort = (koerper, status = 200) => ({ ok: status < 400, status, headers: { get: () => null }, json: async () => koerper, text: async () => String(koerper) });
  return async (ziel) => {
    const u = String(ziel?.url ?? ziel); aufrufe.push(u);
    for (const [teil, a] of Object.entries(antworten)) if (u.includes(teil)) { const v = typeof a === 'function' ? a(u) : a; if (v instanceof Error) throw v; return v?.status ? antwort(v.koerper, v.status) : antwort(v); }
    if (!/^https?:/.test(u) || new URL(u).origin === 'https://satoshisgrid.com') {
      try { const t = readFileSync(join(WURZEL, new URL(u, 'https://satoshisgrid.com/').pathname), 'utf8'); return { ...antwort(t), json: async () => JSON.parse(t) }; } catch { return antwort('', 404); }
    }
    if (u.endsWith('/blocks/tip/height')) return antwort(HOEHE);
    if (u.endsWith('/api/blocks')) return antwort([block(HOEHE, Date.now() - 240000)]);
    if (u.includes('difficulty-adjustment')) return antwort({ progressPercent: 62.1, difficultyChange: -1.7, remainingBlocks: 764, remainingTime: 764 * 6e5, estimatedRetargetDate: Date.now() + 764 * 6e5 });
    if (u.includes('hashrate')) return antwort({ currentHashrate: 1.04e21 });
    if (u.includes('mempool-blocks')) return antwort([{ medianFee: 2.3 }]);
    if (u.endsWith('/mempool')) return antwort({ count: 41234 });
    if (u.includes('lightning')) return antwort({ latest: { total_capacity: 4.3e11 } });
    if (u.includes('binance')) return antwort({ price: '98765.4' });
    return antwort(null, 404);
  };
}

class Lager {
  constructor(o = {}) { this.m = new Map(Object.entries(o)); }
  get length() { return this.m.size; }
  getItem(k) { return this.m.get(k) ?? null; }
  setItem(k, v) { this.m.set(k, String(v)); }
  removeItem(k) { this.m.delete(k); }
}

/**
 * Baut die Seite auf (ohne sie zu starten). sprache 'de'|'en', handy, lokal/sitzung: Startwerte der Speicher,
 * antworten: { 'Teil der Adresse': Wert | { status, koerper } | Error | (url) => … } geht den festen Antworten vor.
 */
export function seite({ sprache = 'de', handy = false, lokal = {}, sitzung = {}, antworten = {}, hash = '', abfragen = {}, navigator = {} } = {}) {
  const doc = new Dokument(), aufrufe = [], ausgaben = [];
  const quelle = readFileSync(join(WURZEL, 'index.html'), 'utf8');
  html(doc, quelle.slice(quelle.indexOf('<body') + quelle.slice(quelle.indexOf('<body')).indexOf('>') + 1, quelle.indexOf('</body>')), doc.body);
  Object.defineProperty(doc.documentElement, 'lang', { get() { return this.getAttribute('lang') || ''; }, set(v) { this.setAttribute('lang', v); }, configurable: true });
  doc.documentElement.lang = 'en';
  const zeit = uhr(Date.UTC(2026, 11, 23, 12));
  let s = 7; Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };   // fester Zufall
  const w = handy ? 390 : 1440, h = handy ? 844 : 900;
  const frage = { '(pointer: coarse)': handy, '(max-width: 640px)': handy, '(max-width: 768px)': handy, '(pointer: coarse) and (orientation: portrait) and (max-width: 600px)': handy, ...abfragen };
  const ort = { _u: new URL('https://satoshisgrid.com/' + hash), geladen: 0, reload() { this.geladen++; }, get href() { return this._u.href; }, get hash() { return this._u.hash; }, set hash(v) { this._u.hash = v; }, get pathname() { return this._u.pathname; }, get search() { return this._u.search; }, get origin() { return this._u.origin; }, replace(v) { this.ersetzt = v; }, assign(v) { this.ersetzt = v; } };
  globalThis._hoerer = {};
  const g = {
    document: doc, window: globalThis, self: globalThis, location: ort, innerWidth: w, innerHeight: h, devicePixelRatio: 2, screen: { width: w, height: h },
    localStorage: new Lager(lokal), sessionStorage: new Lager(sitzung),
    navigator: { language: sprache, languages: [sprache], userAgent: 'Test', clipboard: { texte: [], async writeText(t) { this.texte.push(t); } }, ...navigator },
    history: { replaceState(_, __, u) { ort._u = new URL(u, ort._u); } },
    matchMedia: (q) => ({ matches: !!frage[q], media: q, addEventListener() {}, removeEventListener() {} }),
    getComputedStyle: () => attrappe(), addEventListener: (t, f, o) => anmelden(globalThis, t, f, o), removeEventListener: (t, f) => abmelden(globalThis, t, f),
    dispatchEvent: (ev) => { ev.target ??= globalThis; rufe(globalThis, ev, true); rufe(globalThis, ev, false); return true; },
    CustomEvent: class extends Ereignis {}, Event: Ereignis,
    MutationObserver: Beobachter,
    Node: { TEXT_NODE: 3, ELEMENT_NODE: 1 }, HTMLElement: doc.body.constructor,
    AudioContext: TonKontext, Audio: Klang, WebSocket: Leitung, fetch: netz(aufrufe, antworten),
    File: class { constructor(t, name, o) { this.name = name; this.type = o?.type; } }, ClipboardItem: class { constructor(o) { this.o = o; } },
  };
  for (const [k, v] of Object.entries(g)) setze(k, v);
  URL.createObjectURL = () => 'blob:test'; URL.revokeObjectURL = () => {};
  doc.melde = (m) => Beobachter.melde(m);
  doc.defaultView = globalThis;
  Leitung.alle = []; Leitung.tot = false; Klang.alle = [];
  for (const art of ['log', 'warn', 'error', 'info', 'debug']) console[art] = (...a) => ausgaben.push([art, ...a]);

  // Bilder und Leinwände: laden sofort, haben eine Größe
  const E = doc.body.constructor;
  Object.defineProperty(E.prototype, 'src', { configurable: true, get() { return this.getAttribute('src') ?? ''; }, set(v) { this.setAttribute('src', v); if (this.localName === 'img') { this.width ||= 512; this.height ||= 512; this.naturalWidth = 512; this.naturalHeight = 512; this.complete = true; queueMicrotask(() => this.dispatchEvent(new Ereignis('load', { bubbles: false }))); } } });
  E.prototype.getContext = function (art) { return (this._ctx ||= /webgl/.test(art) ? webgl(this) : flaeche(this)); };
  E.prototype.toBlob = function (f) { f({ size: 4, type: 'image/png' }); };
  E.prototype.toDataURL = () => 'data:image/png;base64,AA==';
  E.prototype.getBoundingClientRect = () => ({ left: 0, top: 0, right: w, bottom: h, width: w, height: h });

  const $ = (q) => doc.querySelector(q);
  const hilfen = {
    doc, $, aufrufe, ausgaben, zeit, ort, lauf: (ms, b) => zeit.lauf(ms, b),
    klick: (q) => { doc.tastatur = false; const e = typeof q === 'string' ? $(q) : q; if (!e) throw new Error('nicht gefunden: ' + q); e.focus?.(); e.click(); return e; },
    taste: (key, o = {}) => { doc.tastatur = true; const code = o.code || (key === ' ' ? 'Space' : /^[a-z]$/i.test(key) ? 'Key' + key.toUpperCase() : key); const ev = new Ereignis('keydown', { key, code, bubbles: true, ...o }); (o.ziel || doc.activeElement || doc.body).dispatchEvent(ev); (o.ziel || doc.activeElement || doc.body).dispatchEvent(new Ereignis('keyup', { key, code, bubbles: true })); return ev; },
    zeiger: (art, x, y, o = {}) => $('#canvas-container canvas').dispatchEvent(new Ereignis(art, { clientX: x, clientY: y, pointerId: 1, isPrimary: true, pointerType: handy ? 'touch' : 'mouse', bubbles: true, ...o })),
    tipp: async (x, y) => { hilfen.zeiger('pointerdown', x, y); await zeit.lauf(80); hilfen.zeiger('pointerup', x, y); await atmen(); },
    text: (q) => $(q)?.textContent.replace(/\s+/g, ' ').trim(),
    zu: (q) => { const e = $(q); return !e || e.classList.contains('hidden'); },
    fehler: () => ausgaben.filter(([a]) => a === 'error').map((x) => x.slice(1).map((y) => y?.stack || String(y)).join(' ')),
    async start() { await import(pathToFileURL(join(WURZEL, 'js/main.js')).href); await atmen(); return globalThis.SatoshisGrid; },
    async tauche() { hilfen.klick('#enter-btn'); await zeit.lauf(400); return globalThis.SatoshisGrid; },
    zahlung(btc, rate = 3, vsize = 180) { return { txid: hexId(), value: Math.round(btc * 1e8), vsize, rate, fee: Math.round(rate * vsize) }; },
    sende(...zahlungen) { Leitung.jetzt.empfange({ 'projected-block-transactions': { added: zahlungen } }); },
    letzte(n = 8) { Leitung.jetzt.empfange({ blocks: Array.from({ length: n }, (_, i) => block(HOEHE - n + 1 + i, Date.now() - 240000 - (n - 1 - i) * 6e5)) }); },   // wie mempool.space: ältester zuerst
    block(hoehe = HOEHE + 1) { Leitung.jetzt.empfange({ block: block(hoehe, Date.now()) }); },
  };
  let nr = 0; const hexId = () => (++nr).toString(16).padStart(64, 'a');
  return hilfen;
}

class Beobachter {
  static alle = new Set();
  static melde(m) {
    for (const b of Beobachter.alle) {
      const { ziel, o } = b;
      if (!o[m.type] || !(ziel === m.target || (o.subtree && ziel.contains(m.target)))) continue;
      if (o.attributeFilter && m.type === 'attributes' && !o.attributeFilter.includes(m.attributeName)) continue;
      if (!b.liste.length) queueMicrotask(() => { const l = b.liste.splice(0); if (l.length) b.f(l, b); });
      b.liste.push(m);
    }
  }
  constructor(f) { this.f = f; this.liste = []; }
  observe(ziel, o) { this.ziel = ziel; this.o = o.attributeFilter ? { attributes: true, ...o } : o; Beobachter.alle.add(this); }
  disconnect() { Beobachter.alle.delete(this); this.liste.length = 0; }
  takeRecords() { return this.liste.splice(0); }
}

export class Klang {
  static alle = [];
  constructor(src = '') { this.src = src; this.paused = true; this.volume = 1; this._h = {}; Klang.alle.push(this); }
  addEventListener(t, f) { (this._h[t] ||= []).push(f); }
  removeEventListener(t, f) { this._h[t] = (this._h[t] || []).filter((x) => x !== f); }
  melde(t) { this['on' + t]?.({}); for (const f of this._h[t] || []) f({}); }
  play() { if (Klang.gesperrt) return Promise.reject(new Error('gesperrt')); this.paused = false; this.melde('playing'); return Promise.resolve(); }
  pause() { this.paused = true; this.melde('pause'); }
  load() {} getAttribute(n) { return this[n] || null; } setAttribute() {} removeAttribute(n) { if (n === 'src') this.src = ''; } canPlayType() { return 'maybe'; }
}
