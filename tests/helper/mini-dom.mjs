// Kleiner Ersatz für das DOM (nur für Tests): genug, damit die Seite unter node --test läuft, ohne Abhängigkeiten.
// Bild, Ton, Uhr und Netz dazu: umgebung.mjs. Jede Testdatei läuft in einem eigenen Prozess.

const REFLEKT = ['id', 'href', 'src', 'alt', 'type', 'lang', 'target', 'rel', 'title', 'placeholder', 'name', 'role'];

export function anmelden(ziel, t, f, o) { (ziel._hoerer[t] ||= []).push({ f, vorab: o === true || !!o?.capture, einmal: !!o?.once }); }
export function abmelden(ziel, t, f) { ziel._hoerer[t] = (ziel._hoerer[t] || []).filter((h) => h.f !== f); }
export function rufe(ziel, ev, vorab) {
  ev.currentTarget = ziel;
  if (!vorab && typeof ziel['on' + ev.type] === 'function') ziel['on' + ev.type](ev);
  for (const h of [...(ziel._hoerer[ev.type] || [])]) {
    if (h.vorab !== vorab) continue;
    if (h.einmal) abmelden(ziel, ev.type, h.f);
    if (typeof h.f === 'function') h.f.call(ziel, ev); else h.f.handleEvent(ev);
  }
}

class Knoten {
  constructor(doc) { this.ownerDocument = doc; this.parentNode = null; this.kinder = []; this._hoerer = {}; }
  get parentElement() { return this.parentNode && this.parentNode.nodeType === 1 ? this.parentNode : null; }
  get childNodes() { return this.kinder; }
  get children() { return this.kinder.filter((k) => k.nodeType === 1); }
  get firstChild() { return this.kinder[0] || null; }
  get lastChild() { return this.kinder[this.kinder.length - 1] || null; }
  get firstElementChild() { return this.children[0] || null; }
  get textContent() { return this.kinder.map((k) => k.textContent).join(''); }
  set textContent(t) { this.replaceChildren(); if (t !== '' && t != null) this.append(String(t)); }
  _knoten(k) { return k && k.nodeType ? k : new Text(this.ownerDocument, String(k)); }
  appendChild(k) { return this.insertBefore(k, null); }
  insertBefore(k, ref) {
    k = this._knoten(k);
    if (k.nodeType === 11) { for (const x of [...k.kinder]) this.insertBefore(x, ref); return k; }
    if (k.parentNode) k.remove();
    const i = ref ? this.kinder.indexOf(ref) : -1;
    if (i < 0) this.kinder.push(k); else this.kinder.splice(i, 0, k);
    k.parentNode = this;
    this.ownerDocument?.melde?.({ type: 'childList', target: this, addedNodes: [k], removedNodes: [] });
    return k;
  }
  append(...ks) { for (const k of ks) this.appendChild(k); }
  prepend(...ks) { const ref = this.kinder[0] || null; for (const k of ks) this.insertBefore(k, ref); }
  replaceChildren(...ks) { for (const k of [...this.kinder]) k.parentNode = null; this.kinder = []; this.append(...ks); }
  removeChild(k) { k.remove(); return k; }
  remove() { const p = this.parentNode; if (!p) return; p.kinder.splice(p.kinder.indexOf(this), 1); this.parentNode = null; this.ownerDocument?.melde?.({ type: 'childList', target: p, addedNodes: [], removedNodes: [this] }); }
  after(...ks) { const p = this.parentNode; const ref = p.kinder[p.kinder.indexOf(this) + 1] || null; for (const k of ks) p.insertBefore(k, ref); }
  before(...ks) { const p = this.parentNode; for (const k of ks) p.insertBefore(k, this); }
  contains(k) { for (let x = k; x; x = x.parentNode) if (x === this) return true; return false; }
  addEventListener(t, f, o) { anmelden(this, t, f, o); }
  removeEventListener(t, f) { abmelden(this, t, f); }
  dispatchEvent(ev) {
    const w = this.ownerDocument.defaultView;
    if (!ev.target) ev.target = this;
    const weg = [];
    for (let x = this; x; x = x.parentNode) weg.push(x);
    if (weg.includes(this.ownerDocument) && w) weg.push(w);
    for (const x of [...weg].reverse()) { if (ev._stop) break; rufe(x, ev, true); }
    for (const x of weg) { if (ev._stop) break; rufe(x, ev, false); if (ev.bubbles === false) break; }
    return !ev.defaultPrevented;
  }
  *_alle() { for (const k of this.children) { yield k; yield* k._alle(); } }
  querySelectorAll(s) { const t = teile(s); return [...this._alle()].filter((e) => t.some((x) => passt(e, x, this))); }
  querySelector(s) { return this.querySelectorAll(s)[0] || null; }
}

class Text extends Knoten {
  constructor(doc, t) { super(doc); this.nodeType = 3; this.data = t; }
  get textContent() { return this.data; }
  set textContent(t) { this.data = String(t); }
  get nodeValue() { return this.data; }
  set nodeValue(t) { this.data = String(t); this.ownerDocument?.melde?.({ type: 'characterData', target: this, addedNodes: [] }); }
  get nodeName() { return '#text'; }
}

class Fragment extends Knoten { constructor(doc) { super(doc); this.nodeType = 11; } }

class KlassenListe {
  constructor(e) { this.e = e; }
  get _l() { return (this.e.getAttribute('class') || '').split(/\s+/).filter(Boolean); }
  _s(l) { this.e.setAttribute('class', l.join(' ')); }
  add(...k) { const l = this._l; for (const x of k) if (!l.includes(x)) l.push(x); this._s(l); }
  remove(...k) { this._s(this._l.filter((x) => !k.includes(x))); }
  contains(k) { return this._l.includes(k); }
  toggle(k, an) { const hat = this.contains(k); const soll = an === undefined ? !hat : !!an; if (soll) this.add(k); else this.remove(k); return soll; }
  get length() { return this._l.length; }
  toString() { return this._l.join(' '); }
}

class Element extends Knoten {
  constructor(doc, tag, ns) {
    super(doc); this.nodeType = 1; this.localName = tag.toLowerCase(); this.namespaceURI = ns || 'http://www.w3.org/1999/xhtml';
    this.tagName = ns && !ns.endsWith('xhtml') ? tag : tag.toUpperCase();
    this.attribute = new Map(); this.style = stil(); this.classList = new KlassenListe(this);
    this.dataset = new Proxy({}, {
      get: (_, k) => (typeof k === 'string' ? this.getAttribute('data-' + k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())) ?? undefined : undefined),
      set: (_, k, v) => { this.setAttribute('data-' + k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase()), v); return true; },
    });
    this.value = ''; this.checked = false; this.open = false; this.disabled = false; this.selected = false;
  }
  getAttribute(n) { return this.attribute.has(n) ? this.attribute.get(n) : null; }
  setAttribute(n, v) { this.attribute.set(n, String(v)); this.ownerDocument.melde?.({ type: 'attributes', target: this, attributeName: n, addedNodes: [] }); }
  removeAttribute(n) { this.attribute.delete(n); }
  hasAttribute(n) { return this.attribute.has(n); }
  toggleAttribute(n, an) { const soll = an === undefined ? !this.hasAttribute(n) : !!an; if (soll) this.setAttribute(n, ''); else this.removeAttribute(n); return soll; }
  get className() { return this.getAttribute('class') || ''; }
  set className(v) { this.setAttribute('class', v); }
  get hidden() { return this.hasAttribute('hidden'); }
  set hidden(v) { this.toggleAttribute('hidden', !!v); }
  get innerHTML() { return this.kinder.map((k) => k.outerHTML ?? k.textContent).join(''); }
  set innerHTML(h) { this.replaceChildren(); html(this.ownerDocument, String(h), this); }
  get outerHTML() { return `<${this.localName}${[...this.attribute].map(([n, v]) => ` ${n}="${v}"`).join('')}>${this.innerHTML}</${this.localName}>`; }
  get nodeName() { return this.tagName; }
  get attributes() { return [...this.attribute].map(([name, value]) => ({ name, value })); }
  get tabIndex() { return Number(this.getAttribute('tabindex') ?? -1); }
  set tabIndex(v) { this.setAttribute('tabindex', v); }
  removeAttributeNS(_, n) { this.removeAttribute(n); }
  setAttributeNS(_, n, v) { this.setAttribute(n, v); }
  select() {}
  setPointerCapture() {}
  requestFullscreen() { this.ownerDocument.fullscreenElement = this; return Promise.resolve(); }
  get isConnected() { let x = this; while (x.parentNode) x = x.parentNode; return x === this.ownerDocument; }
  get nextElementSibling() { const s = this.parentNode ? this.parentNode.children : []; return s[s.indexOf(this) + 1] || null; }
  get previousElementSibling() { const s = this.parentNode ? this.parentNode.children : []; return s[s.indexOf(this) - 1] || null; }
  matches(s) { return teile(s).some((x) => passt(this, x, null)); }
  closest(s) { for (let x = this; x && x.nodeType === 1; x = x.parentNode) if (x.matches(s)) return x; return null; }
  requestSubmit() { this.dispatchEvent(new Ereignis('submit', { bubbles: true })); }
  click() { const ev = new Ereignis('click', { bubbles: true }); this.dispatchEvent(ev); return ev; }
  focus() { this.ownerDocument.activeElement = this; }
  blur() { if (this.ownerDocument.activeElement === this) this.ownerDocument.activeElement = this.ownerDocument.body; }
  scrollIntoView(o) { this.ownerDocument.gescrollt = this; }
  getBoundingClientRect() { return { top: 0, left: 0, width: 0, height: 0, bottom: 0, right: 0 }; }
}
for (const n of REFLEKT) Object.defineProperty(Element.prototype, n, { get() { return this.getAttribute(n) ?? ''; }, set(v) { this.setAttribute(n, v); }, configurable: true });

// style: Eigenschaften setzen und lesen, dazu setProperty
function stil() {
  return Object.defineProperties({}, {
    setProperty: { value(n, v) { this[n] = String(v); } },
    removeProperty: { value(n) { delete this[n]; } },
    getPropertyValue: { value(n) { return this[n] ?? ''; } },
  });
}

export class Ereignis {
  constructor(type, o = {}) { this.type = type; Object.assign(this, o); this.defaultPrevented = false; }
  preventDefault() { this.defaultPrevented = true; }
  stopPropagation() { this._stop = true; }
  stopImmediatePropagation() { this._stop = true; }
}

/* Selektoren: Komma-Listen, Nachfahre (Leerzeichen) und Kind (>), je Teil Tag, #id, .klasse, [attr], [attr=v], [attr*=v], [attr^=v], [attr$=v] */
function teile(s) {
  return s.split(/,(?![^(]*\))/).map((x) => {
    const stufen = []; let rel = ' ';
    for (const t of x.trim().replace(/\s*>\s*/g, ' > ').split(/\s+/)) {
      if (t === '>') { rel = '>'; continue; }
      stufen.push({ rel, teil: zerlege(t) }); rel = ' ';
    }
    return stufen;
  });
}
function zerlege(t) {
  const o = { tag: null, id: null, klassen: [], attr: [], nicht: [], hat: [], fokus: false };
  t = t.replace(/:(not|has)\(([^)]*)\)/g, (_, art, innen) => { (art === 'not' ? o.nicht : o.hat).push(innen); return ''; }).replace(/:focus-visible/g, () => { o.fokus = true; return ''; });
  const re = /(^[a-zA-Z][\w-]*|\*)|#([\w-]+)|\.([\w-]+)|\[([\w-]+)(?:([*^$]?=)["']?([^"'\]]*)["']?)?\]/g;
  let m;
  while ((m = re.exec(t))) {
    if (m[1]) o.tag = m[1] === '*' ? null : m[1].toLowerCase();
    else if (m[2]) o.id = m[2];
    else if (m[3]) o.klassen.push(m[3]);
    else o.attr.push([m[4], m[5], m[6]]);
  }
  return o;
}
function einzel(e, o) {
  if (e.nodeType !== 1) return false;
  if (o.tag && e.localName !== o.tag) return false;
  if (o.id && e.getAttribute('id') !== o.id) return false;
  if (o.nicht.some((n) => e.matches(n)) || o.hat.some((n) => !e.querySelector(n))) return false;
  if (o.fokus && !(e.ownerDocument.activeElement === e && e.ownerDocument.tastatur)) return false;
  for (const k of o.klassen) if (!e.classList.contains(k)) return false;
  for (const [n, op, v] of o.attr) {
    const a = e.getAttribute(n);
    if (a == null) return false;
    if (op === '=' && a !== v) return false;
    if (op === '*=' && !a.includes(v)) return false;
    if (op === '^=' && !a.startsWith(v)) return false;
    if (op === '$=' && !a.endsWith(v)) return false;
  }
  return true;
}
function passt(e, stufen, wurzel) {
  let i = stufen.length - 1;
  if (!einzel(e, stufen[i].teil)) return false;
  let x = e;
  while (i > 0) {
    const rel = stufen[i].rel; i--;
    if (rel === '>') { x = x.parentNode; if (!x || x === wurzel || !einzel(x, stufen[i].teil)) return false; }
    else { do { x = x.parentNode; } while (x && x !== wurzel && x.nodeType === 1 && !einzel(x, stufen[i].teil)); if (!x || x === wurzel || x.nodeType !== 1) return false; }
  }
  return true;
}

export class Dokument extends Knoten {
  constructor() {
    super(null); this.ownerDocument = this; this.nodeType = 9;
    this.documentElement = this.createElement('html'); this.appendChild(this.documentElement);
    this.head = this.createElement('head'); this.body = this.createElement('body');
    this.documentElement.append(this.head, this.body);
    this.title = ''; this.hidden = false; this.referrer = ''; this.fonts = { ready: Promise.resolve() }; this.activeElement = this.body; this.currentScript = null; this.fullscreenElement = null; this.tastatur = false;
  }
  createElement(t) { return new Element(this, t); }
  createElementNS(ns, t) { return new Element(this, t, ns); }
  createTextNode(t) { return new Text(this, t); }
  createDocumentFragment() { return new Fragment(this); }
  exitFullscreen() { this.fullscreenElement = null; return Promise.resolve(); }
  getElementById(id) { return this.querySelector('#' + id); }
}

/* Baut aus HTML Knoten (ohne Skripte, Stile, noscript); reicht für index.html und die Bausteine der Seite. */
const ZEICHEN = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: '\u00a0', middot: '·', hellip: '…' };
export function html(doc, quelle, ziel) {
  const stapel = [ziel];
  // Die erste Gruppe überspringt, was keine Knoten ergibt: Kommentare, Doctype, Skripte, Stile
  const re = /(<!--[\s\S]*?-->|<!DOCTYPE[^>]*>|<(?:script|style|noscript)\b[\s\S]*?<\/(?:script|style|noscript)\s*>)|<\/([\w-]+)\s*>|<([\w-]+)((?:\s+[\w:-]+(?:=(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>|([^<]+)/g;
  const leer = new Set(['img', 'input', 'br', 'meta', 'link', 'hr', 'source', 'path', 'circle', 'line', 'rect', 'use', 'ellipse']);
  let m;
  while ((m = re.exec(quelle))) {
    if (m[1]) continue;
    m.splice(1, 1);
    const oben = stapel[stapel.length - 1];
    if (m[1]) { stapel.pop(); continue; }
    if (m[5]) { if (m[5].trim()) oben.append(m[5].replace(/&(amp|lt|gt|quot|nbsp|middot|hellip);/g, (_, n) => ZEICHEN[n])); continue; }
    const tag = m[2];
    const e = /^(svg|g|path|line|circle|rect)$/.test(tag) ? doc.createElementNS('http://www.w3.org/2000/svg', tag) : doc.createElement(tag);
    for (const a of m[3].matchAll(/([\w:-]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) e.setAttribute(a[1], a[2] ?? a[3] ?? a[4] ?? '');
    oben.append(e);
    if (e.hasAttribute('checked')) e.checked = true;
    if (e.hasAttribute('value')) e.value = e.getAttribute('value');
    if (!m[4] && !leer.has(tag)) stapel.push(e);
  }
  return ziel;
}
